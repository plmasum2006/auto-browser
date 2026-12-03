const express = require('express');
const puppeteer = require('puppeteer');
const app = express();

const PORT = process.env.PORT || 10000;

app.use(async (req, res) => {
    const targetUrl = req.query.url;
    if (!targetUrl) {
        return res.send('<h3>Auto Browser Ready!</h3><p>ব্যবহারের নিয়ম: লিংকের শেষে <b>?url=আপনার_লিংক</b> যোগ করুন।</p>');
    }

    let browser;
    try {
        browser = await puppeteer.launch({
            headless: "new",
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        });

        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');

        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await new Promise(resolve => setTimeout(resolve, 3000));

        const clicked = await page.evaluate(() => {
            const elements = Array.from(document.querySelectorAll('a, button, div[role="button"], span'));
            const btn = elements.find(el => el.offsetWidth > 0 && el.innerText && el.innerText.trim().toLowerCase() === 'follow link');
            if (btn) {
                btn.click();
                return true;
            }
            return false;
        });

        if (clicked) {
            await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 }).catch(() => {});
        }

        const finalUrl = page.url();
        await browser.close();
        return res.redirect(finalUrl);

    } catch (error) {
        if (browser) await browser.close();
        res.status(500).send(`<h3>Error:</h3><pre>${error.message}</pre>`);
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
