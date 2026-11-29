<h1 align="center">پنل BPB</h1>

#### 🌏 Readme in [English](README.md)

<p align="center">
  <img src="docs/assets/images/panel-overview.jpg" alt="Panel overview">
</p>
<br>

## معرفی پروژه

یک پنل سبک برای راه‌اندازی و مدیریت اشتراک‌های خصوصی **VLESS** روی Cloudflare Workers و Pages از طریق [BPB Wizard](https://github.com/bia-pain-bache/BPB-Wizard).

🌟 اگه **پنل BPB** براتون مفید بود، حمایت شما باعث دلگرمیه.

### USDT (BEP20)

```text
0xbdf15d41C56f861f25b2b11C835bd45dfD5b792F
```

## ویژگی‌ها

- **اشتراک‌های VLESS:** پروفایل‌های Normal، Fragment و Raw.
- **پنل ساده:** مدیریت تنظیمات، اطلاعات اتصال و اشتراک‌ها از یک بخش.
- **قوانین مسیریابی:** دور زدن سرویس‌های انتخابی و مسدود کردن تبلیغات، بدافزار، فیشینگ و ترافیک ناخواسته.
- **Chain Proxy:** پشتیبانی از VLESS، VMess، Shadowsocks، SOCKS و HTTP.
- **پشتیبانی از کلاینت‌ها:** هسته‌های Xray، Sing-box و Clash/Mihomo.
- **دسترسی خصوصی:** پنل رمزدار و مسیر امن برای اشتراک‌ها.
- **تنظیمات اتصال:** Clean IP، Proxy IP، DNS، پورت‌ها، Fragment و ECH.
- **اشتراک‌گذاری تنظیمات:** خروجی گرفتن، وارد کردن و اشتراک‌گذاری تنظیمات پنل.
- **Telegram Web Proxy:** اتصال مستقل تلگرام از طریق Cloudflare Worker.

## محدودیت‌ها

- **UDP:** VLESS روی Worker تونل عمومی UDP ارائه نمی‌دهد. درخواست‌های DNS روی پورت ۵۳ جداگانه مدیریت می‌شوند؛ این به معنی پشتیبانی از UDP عمومی نیست.
- **سقف درخواست:** هر Worker محدودیت روزانه درخواست دارد؛ مصرف VLESS باید با سقف پلن Cloudflare متناسب باشد.
- **Telegram Web Proxy:** به Cloudflare Worker و Durable Object نیاز دارد و روی Pages در دسترس نیست. تماس صوتی و تصویری تلگرام را فراهم نمی‌کند.

## شروع به کار

- [روش‌های راه‌اندازی](https://bia-pain-bache.github.io/BPB-Worker-Panel/fa/wizard/)
- [راهنمای تنظیمات](https://bia-pain-bache.github.io/BPB-Worker-Panel/fa/configuration/)
- [نحوه‌ی استفاده](https://bia-pain-bache.github.io/BPB-Worker-Panel/fa/usage/)
- [پرسش‌های متداول](https://bia-pain-bache.github.io/BPB-Worker-Panel/fa/faq/)

## برنامه‌های پشتیبانی‌شده

<div dir="rtl">

| برنامه | حداقل نسخه | پشتیبانی از Fragment |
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

</div>

---

### تشکر ویژه

- مراجع پیاده‌سازی VLESS روی Cloudflare: [3Kmfi6HP](https://github.com/3Kmfi6HP/EDtunnel)
- ابزارهای IP ترجیحی کلادفلر: [badafans](https://github.com/badafans/Cloudflare-IP-SpeedTest)، [XIU2](https://github.com/XIU2/CloudflareSpeedTest)
- پیاده‌سازی Telegram Web Proxy: [MHDLabs/TWP-CF](https://github.com/MHDLabs/TWP-CF)
- مرجع ایده‌های استقرار و مبهم‌سازی کد روی Cloudflare: [Jasaz](https://github.com/itsyebekhe/jasaz)
