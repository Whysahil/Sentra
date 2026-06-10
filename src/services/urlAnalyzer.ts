import dns from 'node:dns';
import https from 'https';
import tls from 'tls';

export interface UrlAnalysisResult {
    status: string;
    score: number;
    domainAge: number;
    registrar: string;
    hosting: string;
    ipLocation: string;
    sslValid: boolean;
    sslIssuer: string;
    vtDetections: number;
    vtTotal: number;
    gsbThreat: boolean;
    phishingIndicators: string[];
    url: string;
}

export async function analyzeUrl(urlStr: string): Promise<UrlAnalysisResult> {
    let urlObj: URL;
    try {
        urlObj = new URL(urlStr.startsWith('http') ? urlStr : `https://${urlStr}`);
    } catch (e) {
        throw new Error('Invalid URL representation');
    }

    const hostname = urlObj.hostname;

    // 1. IP and Location Information
   // 1. IP and Location Information
let ip = '';
let hosting = 'Unknown';
let ipLocation = 'Unknown';

try {
    const lookup = await dns.promises.lookup(hostname);

    ip = lookup.address;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
        const ipRes = await fetch(`http://ip-api.com/json/${ip}`, {
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (ipRes.ok) {
            const ipData = await ipRes.json() as any;

            hosting = ipData.isp || ipData.org || 'Unknown';
            ipLocation = `${ipData.city || 'Unknown'}, ${ipData.country || 'Unknown'}`;
        }
    } catch {
        clearTimeout(timeoutId);
    }
} catch (error) {
    console.warn('DNS lookup failed:', error);
}
     
    // 2. SSL Validity
    let sslValid = false;
    let sslIssuer = 'Unknown';
    try {
        const sslResult = await new Promise<{ valid: boolean, issuer: string }|null>((resolve) => {
            const req = https.request({
                host: hostname,
                port: 443,
                method: 'HEAD',
                timeout: 5000,
                rejectUnauthorized: false
            }, (res) => {
                const socket = res.socket as tls.TLSSocket;
                const cert = socket.getPeerCertificate();
                resolve({ 
                    valid: socket.authorized, 
                    issuer: String(cert?.issuer?.O || cert?.issuer?.CN || 'Unknown') 
                });
            });
            req.on('error', () => resolve(null));
            req.on('timeout', () => { req.destroy(); resolve(null); });
            req.end();
        });
        if (sslResult) {
            sslValid = sslResult.valid;
            sslIssuer = sslResult.issuer;
        }
    } catch (e) {
        console.error('SSL check failed', e);
    }

    // 3. WHOIS / RDAP (Domain Age & Registrar)
    let domainAge = 0;
    let registrar = 'Unknown';
    try {
        const parts = hostname.split('.');
        const domain = parts.length > 2 ? parts.slice(-2).join('.') : hostname;
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), 10000);
        try {
            const rdapRes = await fetch(`https://rdap.org/domain/${domain}`, { 
                signal: controller.signal,
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
            });
            clearTimeout(id);
            if (rdapRes.ok) {
                const rdapData = await rdapRes.json() as any;
                
                if (rdapData.entities) {
                    const regEntity = rdapData.entities.find((e: any) => e.roles?.includes('registrar'));
                    if (regEntity && regEntity.vcardArray && regEntity.vcardArray.length > 1) {
                        const fn = regEntity.vcardArray[1]?.find((v: any) => v[0] === 'fn');
                        if (fn && fn.length > 3) registrar = fn[3];
                    }
                }

                if (rdapData.events) {
                    const regEvent = rdapData.events.find((e: any) => e.eventAction === 'registration');
                    if (regEvent && regEvent.eventDate) {
                        const regDate = new Date(regEvent.eventDate);
                        const diffTime = Math.abs(Date.now() - regDate.getTime());
                        domainAge = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                    }
                }
            }
        } catch(e) {
            clearTimeout(id);
        }
    } catch (e) {
        console.error('RDAP lookup failed', e);
    }

    // 4. VirusTotal
    let vtDetections = 0;
    let vtTotal = 0;
    const vtKey = process.env.VIRUSTOTAL_API_KEY;
    if (vtKey) {
        try {
            const encodedUrl = Buffer.from(urlObj.href).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
            const vtRes = await fetch(`https://www.virustotal.com/api/v3/urls/${encodedUrl}`, {
                headers: { 'x-apikey': vtKey }
            });
            if (vtRes.ok) {
                const vtData = await vtRes.json() as any;
                vtDetections = vtData.data.attributes.last_analysis_stats.malicious || 0;
                vtTotal = Object.keys(vtData.data.attributes.last_analysis_results || {}).length || 0;
            }
        } catch (e) {
            console.error('VirusTotal lookup failed', e);
        }
    }

    // 5. Google Safe Browsing
    let gsbThreat = false;
    const gsbKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
    if (gsbKey) {
        try {
            const gsbRes = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${gsbKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    client: { clientId: "sentra", clientVersion: "1.0.0" },
                    threatInfo: {
                        threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
                        platformTypes: ["ANY_PLATFORM"],
                        threatEntryTypes: ["URL"],
                        threatEntries: [{ url: urlObj.href }]
                    }
                })
            });
            if (gsbRes.ok) {
                const gsbData = await gsbRes.json() as any;
                if (gsbData.matches && gsbData.matches.length > 0) {
                    gsbThreat = true;
                }
            }
        } catch (e) {
            console.error('GSB lookup failed', e);
        }
    }

    // Calculate Rule-Based Risk Score (0 = Clean, 100 = Malicious)
    let score = 0;
    const phishingIndicators: string[] = [];
    
    if (!sslValid) {
        score += 20;
        phishingIndicators.push("Invalid or missing SSL certificate");
    }
    if (domainAge > 0 && domainAge < 30) {
        score += 30;
        phishingIndicators.push(`Domain is very young (${domainAge} days old)`);
    }
    
    if (vtDetections > 0) {
        score += Math.min(vtDetections * 10, 50);
        phishingIndicators.push(`Flagged by ${vtDetections} security vendors on VirusTotal`);
    } else if (vtKey && vtTotal > 0) {
        phishingIndicators.push(`Clean on VirusTotal (${vtTotal} engines)`);
    } else if (!vtKey) {
        phishingIndicators.push(`VirusTotal configuration missing`);
    }

    if (gsbThreat) {
        score += 50; 
        phishingIndicators.push("Flagged by Google Safe Browsing");
    }
    
    if (urlObj.hostname.split('.').length > 4) {
        score += 15;
        phishingIndicators.push("Excessive subdomains detected");
    }
    const homoglyphs = /xn--/;
    if (homoglyphs.test(urlObj.hostname)) {
        score += 30;
        phishingIndicators.push("Punycode (possible homograph attack) detected in hostname");
    }

    score = Math.min(score, 100);

    let status = 'clean';
    if (score >= 60) status = 'phishing';
    else if (score >= 30) status = 'suspicious';

    return {
        status,
        score,
        domainAge,
        registrar,
        hosting,
        ipLocation,
        sslValid,
        sslIssuer,
        vtDetections,
        vtTotal,
        gsbThreat,
        phishingIndicators,
        url: urlObj.href
    };
}
