// Records your portfolio website and saves it as the video shown on the room's TV.
//
// One time setup:   npm install && npx playwright install chromium
// (ffmpeg must also be installed on your computer)
// Run:              npm run record
// Other site:       npm run record -- https://your-other-url
import { chromium } from 'playwright'
import { execFileSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'

const url = process.argv[2] || 'https://nitheesh2315.github.io/nitheesh-portfolio/'
const output = 'static/assets/videoPortfolio.mp4'
const sections = ['about', 'projects', 'journey', 'join', 'contact'] // ids to visit, in order
const width = 1280
const height = 640 // 2:1, same ratio as the TV screen

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-rec-'))
const browser = await chromium.launch()
const context = await browser.newContext({
    viewport: { width, height },
    recordVideo: { dir: tmp, size: { width, height } }
})
const startedAt = Date.now()
const page = await context.newPage()

await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)

// Skip the "press & hold" intro screen if the site has one
const skip = page.getByText(/skip intro/i).first()
if(await skip.count())
{
    await skip.click({ timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(2500)
}
// Everything before this moment (the intro) is cut from the final video
const trimSeconds = ((Date.now() - startedAt) / 1000) - 1.2

await page.mouse.move(width / 2, height / 2)

// Visit every section with a smooth scroll, then go back to the top so the video loops
for(const id of sections)
{
    await page.evaluate((_id) => {
        const element = document.getElementById(_id)
        if(element)
            element.scrollIntoView({ behavior: 'smooth', block: 'start' })
        else
            window.scrollBy({ top: window.innerHeight, behavior: 'smooth' })
    }, id)
    await page.waitForTimeout(1800)
    for(let i = 0; i < 30; i++) { await page.mouse.wheel(0, 12); await page.waitForTimeout(60) }
    await page.waitForTimeout(1200)
}
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
await page.waitForTimeout(3000)

await context.close()
await browser.close()

const webm = fs.readdirSync(tmp).find((f) => f.endsWith('.webm'))
execFileSync('ffmpeg', [
    '-y', '-ss', String(Math.max(0, trimSeconds)), '-i', path.join(tmp, webm),
    '-vf', 'scale=1024:512', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-crf', '20', '-movflags', '+faststart', '-an', output
], { stdio: 'inherit' })

console.log(`Saved ${output}`)
