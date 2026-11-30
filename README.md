<h1 align="center">BPB Panel</h1>

### 🌏 Readme in [Farsi](README_fa.md)

<p align="center">
  <img src="docs/assets/images/panel-overview.jpg" alt="Panel overview">
</p>
<br>

## Introduction

A lightweight panel for deploying and managing private **VLESS** subscriptions on Cloudflare Workers and Pages through [BPB Wizard](https://github.com/bia-pain-bache/BPB-Wizard).

🌟 If you find **BPB Panel** useful, your support makes a difference.

### USDT (BEP20)

```text
0xbdf15d41C56f861f25b2b11C835bd45dfD5b792F
```

## Features

- **VLESS subscriptions:** Normal, Fragment and Raw profiles.
- **Simple panel:** Manage settings, credentials and subscriptions from one place.
- **Routing rules:** Bypass selected regions and services, block ads, malware, phishing and unwanted traffic.
- **Chain Proxy:** Supports VLESS, VMess, Shadowsocks, SOCKS and HTTP.
- **Multiple clients:** Xray, Sing-box and Clash/Mihomo.
- **Private access:** Password-protected panel and secure subscription path.
- **Custom routing:** Clean IPs, Proxy IPs, DNS, ports, Fragment and ECH settings.
- **Settings sharing:** Export, import and share panel settings.
- **Telegram Web Proxy:** An independent Telegram connection through a Cloudflare Worker.

## Limitations

- **UDP:** Worker-based VLESS does not provide general UDP forwarding. VLESS DNS requests on port 53 are handled separately; this does not make it a general UDP tunnel.
- **Request limit:** Each Worker has a daily request quota. VLESS usage should be sized for the limits of your Cloudflare plan.
- **Telegram Web Proxy:** Requires a Cloudflare Worker with Durable Objects and is not available on Pages. It does not provide Telegram voice or video calls.

## Getting started

- [Installation methods](https://bia-pain-bache.github.io/BPB-Worker-Panel/wizard/)
- [Configuration](https://bia-pain-bache.github.io/BPB-Worker-Panel/configuration/)
- [How to use](https://bia-pain-bache.github.io/BPB-Worker-Panel/usage/)
- [FAQ](https://bia-pain-bache.github.io/BPB-Worker-Panel/faq/)

## Supported Clients

| Client | Minimum version | Fragment |
| :---: | :---: | :---: |
| **v2rayNG** | 2.2.3 | :heavy_check_mark: |
| **MahsaNG** | 16 | :heavy_check_mark: |
| **v2rayN** | 7.22.5 | :heavy_check_mark: |
| **Streisand** | 1.6.71 | :heavy_check_mark: |
| **Sing-box** | 1.12.0 | :heavy_check_mark: |
| **husi** | 1.3.2 | :heavy_check_mark: |
| **Clash Meta** | - | :x: |
| **Clash Verge Rev** | - | :x: |
| **FLClash** | - | :x: |

---

### Special Thanks

- Cloudflare VLESS implementation reference: [3Kmfi6HP](https://github.com/3Kmfi6HP/EDtunnel)
- CF preferred IP tools: [badafans](https://github.com/badafans/Cloudflare-IP-SpeedTest), [XIU2](https://github.com/XIU2/CloudflareSpeedTest)
- Telegram Web Proxy implementation: [MHDLabs/TWP-CF](https://github.com/MHDLabs/TWP-CF)
- Cloudflare deployment and obfuscation workflow reference: [Jasaz](https://github.com/itsyebekhe/jasaz)
