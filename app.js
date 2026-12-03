const express = require('express');
const puppeteer = require('puppeteer');
const app = express();

const PORT = process.env.PORT || 10000;

app.use(async (req, res) => {
    // পুরো query string থেকে url নেওয়া (যাতে & চিহ্ন থাকলেও লিংক কেটে না যায়)
    const rawQuery = req.originalUrl.split('?url=')[1];
    if (!rawQuery) {
        return res.send(`
            <h3>Auto Browser Tester</h3>
            <form action="/" method="get">
                <input type="text" name="url" placeholder="এখানে আপনার পুরো লিংক পেস্ট করুন..." style="width:400px; padding:8px;" required />
                <button type="submit" style="padding:8px 16px;">Open & Click</button>
            </form>
        `);
    }

    const targetUrl = decodeURIComponent(rawQuery);
    let browser;

    try {
        browser = await puppeteer.launch({
            headless: "new",
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        });

        const page = await browser.newPage();
        await page.setViewport({ width: 1280, height: 720 });
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');

        // ১. পেজ লোড করা
        await page.goto(targetUrl, { waitUntil: 'networkidle2', timeout: 25000 });
        await new Promise(resolve => setTimeout(resolve, 3000));

        // ২. "Follow Link" বাটন খুঁজে ক্লিক করা
        const clicked = await page.evaluate(() => {
            const elements = Array.from(document.querySelectorAll('a, button, div[role="button"], span'));
            const btn = elements.find(el => el.offsetWidth > 0 && el.innerText && el.innerText.trim().toLowerCase().includes('follow link'));
            if (btn) {
                btn.click();
                return true;
            }
            return false;
        });

        if (clicked) {
            // ক্লিক হওয়ার পর নতুন পেজ লোড হওয়া পর্যন্ত অপেক্ষা
            await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {});
            const finalUrl = page.url();
            await browser.close();
            return res.redirect(finalUrl);
        } else {
            // বাটন না পেলে ব্রাউজারের ভেতরে কী পেজ এসেছে তার লাইভ স্ক্রিনশট দেখাবে
            const screenshot = await page.screenshot({ encoding: 'base64' });
            const title = await page.title();
            const currentUrl = page.url();
            await browser.close();

            return res.send(`
                <h3>Follow Link বাটনটি পাওয়া যায়নি!</h3>
                <p><b>লোড হওয়া পেজের টাইটেল:</b> ${title}</p>
                <p><b>বর্তমান URL:</b> ${currentUrl}</p>
                <p><b>সার্ভার ব্রাউজারে যা দেখা যাচ্ছে:</b></p>
                <img src="data:image/png;base64,${screenshot}" style="border:2px solid #000; max-width:100%;" />
            `);
        }

    } catch (error) {
        if (browser) await browser.close();
        res.status(500).send(`<h3>Error:</h3><pre>${error.message}</pre>`);
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
