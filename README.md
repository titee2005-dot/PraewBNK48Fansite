# All the way Beside Praew.

เว็บไซต์แฟนคลับ Praew BNK48 แบบไม่เป็นทางการ ใช้ Next.js App Router, React, TypeScript และ Tailwind CSS ภาพประกอบเป็นการเดินทางริมทะเล ไม่มีการสร้างใบหน้าแพรวด้วย AI

## เริ่มต้น

ทดสอบบน Windows ด้วย Node.js 24 และ npm 11 ใช้คำสั่งในโฟลเดอร์โปรเจกต์

```sh
npm ci
npm run dev
```

เปิด [เว็บในเครื่อง](http://localhost:3000) หากใช้ PowerShell ที่ปิดการรันสคริปต์ ให้ใช้ npm.cmd แทน npm

## เตรียมเผยแพร่

เพิ่มค่าต่อไปนี้ใน .env.local แล้ว build ใหม่ ใช้โดเมนจริงที่ไม่มี / ต่อท้ายและอีเมลสาธารณะของผู้ดูแล ห้ามใช้ secret ในตัวแปร NEXT_PUBLIC

- `NEXT_PUBLIC_SITE_URL` สำหรับ canonical, Open Graph, sitemap และ robots หากเว้นว่างจะใช้ http://localhost:3000
- `NEXT_PUBLIC_CONTACT_EMAIL` สำหรับลิงก์แจ้งลิขสิทธิ์ใน /privacy หากเว้นว่างจะแสดงว่าช่องทางยังไม่เปิด

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

รัน `npm test` ในอีกเทอร์มินัลขณะที่เปิด production server ไว้ คำสั่งนี้ตรวจตัวอ่านข้อมูลใน API (`npm run test:unit` รันได้โดยไม่ต้องเปิด server) แล้วตามด้วย smoke test (`npm run test:smoke`) ชุดทดสอบใช้ Playwright กับ Microsoft Edge แบบ headless และโปรไฟล์ชั่วคราว ปรับ TEST_URL หรือ BROWSER_CHANNEL ได้ ภาพทดสอบอยู่ใน checks ซึ่งไม่เข้า Git ตรวจ HTTP, ความกว้าง, ข้อผิดพลาด JavaScript และเส้นทางหลักรวมถึงการส่งออกไฟล์ การทดสอบไม่ได้ยืนยันการเล่น YouTube ในทุกประเทศหรือประสิทธิภาพมือถือจริง

## เปิดดูระหว่างแก้

`npm run dev -- -p 3131` เปิด http://localhost:3131 หน้าเว็บอัปเดตเองทุกครั้งที่บันทึกไฟล์ ไม่ต้อง build ใหม่

## หน้า admin

เพิ่ม `ADMIN_PASSWORD` (อย่างน้อย 10 ตัวอักษร) ใน .env.local แล้วเปิดเซิร์ฟเวอร์ใหม่ จากนั้นเข้า /admin

- เพิ่ม แก้ไข ซ่อน และลบงาน พร้อมโปสเตอร์ แก้หรือซ่อนงานที่มากับเว็บและงานที่ดึงอัตโนมัติได้ด้วย
- เพิ่มภาพในแกลเลอรีพร้อมชื่อเพจและลิงก์โพสต์ เลือกหมวดหรือพิมพ์หมวดใหม่ได้ ภาพใหม่ขึ้นก่อนเสมอ หน้าแรกแสดง 8 ภาพแรก ภาพแนวนอนติ๊กให้สุ่มขึ้นหน้าปกได้
- ข้อมูลอยู่ใน `data/content.json` และภาพใน `data/uploads` เปลี่ยนที่เก็บได้ด้วย `CONTENT_DIR` โฟลเดอร์นี้ไม่เข้า Git ควรสำรองไว้
- บน Vercel ข้อมูลและภาพเก็บใน Vercel Blob แทนโฟลเดอร์ data ดูหัวข้อถัดไป

ทดสอบด้วย `npm run test:admin` โดยตั้ง ADMIN_PASSWORD ให้ตรงกับเซิร์ฟเวอร์ และให้เซิร์ฟเวอร์ใช้ CONTENT_DIR ชั่วคราว

## ขึ้น Vercel

1. นำโปรเจกต์ขึ้น GitHub แล้ว Import ใน Vercel
2. ที่ Storage สร้าง Blob แบบ **Private** แล้วเชื่อมกับโปรเจกต์ Vercel จะใส่ตัวแปรของ Blob ให้เอง
3. ที่ Settings → Environment Variables เพิ่ม `ADMIN_PASSWORD` และเพิ่ม `NEXT_PUBLIC_SITE_URL` เมื่อมีโดเมนของตัวเอง
4. Redeploy แล้วเข้า /admin

ใช้ Blob แบบ Private เท่านั้น เพราะแบบ Public อ่านข้อมูลล่าสุดทันทีหลังบันทึกไม่ได้ ภาพยังเปิดดูได้ตามปกติผ่าน /uploads ข้อมูลใน `data` ของเครื่องไม่ได้ย้ายขึ้นไปเอง

## แก้เนื้อหา

หน้าของที่ระลึก โปสการ์ด วันเกิด กิจกรรมแฟนคลับ และความเป็นส่วนตัว ปิดไว้ชั่วคราวที่ `paused` ใน src/content/site.ts ลบชื่อออกจากรายการเพื่อเปิดหน้าและลิงก์กลับมา

- [src/content/site.ts](src/content/site.ts) จัดการชื่อหน้า เมนู และภาพ เก็บไฟล์ที่ได้รับอนุญาตใน public แล้วใส่พาธที่เริ่มด้วย / ใส่ชื่อ เครดิต ลิงก์โพสต์ ขนาดจริงและคำบรรยายใน photos หน้าแรกแสดง 6 ภาพแรก หน้าปกเปิดด้วยวิดีโอใน coverVideo ซึ่งเป็นไฟล์ใน public สามขนาดสำหรับมือถือ โน้ตบุ๊ก และจอ 4K ถ้าเปลี่ยนวิดีโอให้ตั้งชื่อไฟล์ใหม่ เพราะเบราว์เซอร์เก็บไฟล์เดิมไว้ 30 วัน โหมดภาพเริ่มที่ firstCover บนคอมแสดงตามลำดับใน wideCovers ส่วนมือถือเลือก 4 ภาพจากภาพที่ใส่ phone: true ไว้ใน cover เปลี่ยนชุดวันละครั้ง การเพิ่มหน้าใหม่ต้องเพิ่มส่วนแสดงผลใน src/app/[slug]/page.tsx ด้วย
- [src/content/archive.ts](src/content/archive.ts) เก็บสมาชิก ช่องทาง คลิป ผลงาน และโปรเจกต์ ใช้วันที่เผยแพร่คลิปแบบ YYYY-MM-DD เรียงเก่าไปใหม่ ระบุ release สำหรับเพลงและ stream เมื่อมีลิงก์ที่ยืนยันได้ หน้า Journey และ Year in Review อ่านรายการเดียวกัน วันที่ใน Music เป็นวันที่เผยแพร่ MV ตัวกรองจะปรากฏตามข้อมูลที่มี
- [src/content/events.ts](src/content/events.ts) เก็บงานที่ตรวจประกาศแล้ว ใช้ Station และ id ไม่ซ้ำกัน ใส่ source เป็นลิงก์ประกาศและวางภาพใน public/events/{id}.webp ระบุวันแบบ YYYY-MM-DD และ endTime แบบ HH:mm ตามเวลาไทย งานที่ไม่มีเวลาจบจะย้ายไปประวัติเมื่อขึ้นวันถัดจาก endDate หรือ date
- [API ตารางและสถิติ](src/app/api/praew/route.ts) อ่านหน้าสมาชิก iAM48 และดัชนีงาน Praew ของ BNK48 Ota ตรวจรายชื่อในหน้ารายละเอียดก่อนนำเข้ารายการที่มีโพสต์หรือภาพประกาศ เว็บไซต์ขอตรวจทุก 30 นาทีเมื่อเปิดใช้งาน หากต้นทางเปลี่ยนโครงสร้าง ควรตรวจตัวอ่านข้อมูลอีกครั้ง งานที่พบและโปสเตอร์ถูกเก็บใน data จึงอยู่ในประวัติต่อหลังจบงาน
- เปิดอ่านเพจโดยตรงได้ด้วย BNK48_PAGE_ACCESS_TOKEN ฝั่งเซิร์ฟเวอร์ใน .env.local หรือ secret ของโฮสต์ แล้วเริ่มเซิร์ฟเวอร์ใหม่ ใช้เฉพาะโทเคนที่มีสิทธิ์อ่านเพจ BNK48 ห้ามใช้ NEXT_PUBLIC_ หรือ commit โทเคน ตัวอ่านตรวจ 60 โพสต์ล่าสุด เลือกเฉพาะที่มีชื่อแพรว ภาพ สถานที่ 📍 และวันที่ภาษาอังกฤษหนึ่งช่วงหลัง 🗓️, 📅 หรือ Date เช่น 25–27 DEC 2026 โพสต์ที่มีรายละเอียดเฉพาะในรูปต้องตรวจเพิ่มเอง
- [src/app/style.css](src/app/style.css) มีตัวแปรสี ธีมกลางคืน การตอบสนองตามขนาดจอ และ reduced motion ไฟล์ src/app/journey.css จัดการแถบเมนูและปุ่ม src/app/line.css จัดการป้ายสถานี โพลารอยด์ และท้ายหน้า หน้าปกอยู่ที่ src/components/hero.css และวิดีโอปกอยู่ใน CoverClip.tsx ตรวจตำแหน่งใบหน้าบนมือถือเมื่อเปลี่ยนรูป
- [src/content/videos.ts](src/content/videos.ts) เก็บคลิปอื่น ๆ ทั้งหมด แยกตามหมวด (Performance, Shock Me Girls, NAKA Channel ฯลฯ) ใส่ songId ให้การแสดงที่ต้องการให้ขึ้นคู่กับเพลงในหน้า Music ถ้าไม่รู้วันที่แน่ชัดให้ใส่แค่ปี
- [src/content/series.ts](src/content/series.ts) เก็บสถานี Shock Me Girls ในหน้าแรก (บัตรตัวละคร นักแสดง และรายการตอนตามซีซัน) อ้าง id ของคลิปใน videos.ts
- รูปแกลเลอรีมาจาก photos ใน src/content/site.ts และรูปโปรไฟล์จาก member.image ใน src/content/archive.ts เก็บไว้ที่ public/images/praew และระบุขนาดหลังอ่าน EXIF orientation ภาพโปรโมตเป็นของ BNK48 / iAM และภาพงานวันเกิด 20 ธ.ค. 2026 เป็นของ Beside Praew ทั้งหมดใส่เครดิตและลิงก์ไว้ แต่ยังไม่ได้ขออนุญาตเจ้าของ

## แหล่งข้อมูลและขอบเขต

ตรวจข้อมูลจาก [BNK48](https://www.bnk48.com/index.php?memberId=126&page=listMembers), [iAM48](https://app.bnk48.com/members/bnk48/praew), [คลิปแนะนำรุ่น 6](https://www.youtube.com/watch?v=VR1nJLx4xpw), [เพลงเดบิวต์](https://www.youtube.com/watch?v=jRVOQHriw2w) และ [อยากจะไปกับเธอ](https://www.youtube.com/watch?v=qdBtGpZl_jE) พร้อมลิงก์คลิปแต่ละรายการในเว็บ ยังไม่ได้ยืนยันโซเชียลส่วนบุคคลครบทุกบัญชี แฟนโปรเจกต์ ตารางงาน และภาพงานวันเกิดจึงต้องตรวจเพิ่มเติมก่อนลงจริง

ภาพ summer-rail, coast, window, flowers และ sunset เป็นภาพประกอบ AI ที่ไม่ได้ใช้บนเว็บแล้ว ภาพแพรวจาก [Debut Stage](https://commons.wikimedia.org/wiki/File:Praew_BNK48_@BNK48_6th_Generation_Debut_Stage_11-10-2025.jpg) และ [Roadshow](https://commons.wikimedia.org/wiki/File:Praew_BNK48_@BNK48,_CGM48_Kimi_to_Doko_ka_e_Ikitai_Roadshow_17-10-2026.jpg) โดย Chanokchon ผ่าน Wikimedia Commons ภายใต้ [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) ปรับขนาด บีบอัด จัดกรอบเมื่อแสดงผลภายใต้สัญญาเดียวกัน ภาพปกคลิปมาจาก YouTube และวิดีโอใช้ youtube-nocookie หลังคลิก ยกเว้นวิดีโอปกที่เล่นเองแบบไม่มีเสียง ไม่มีการโฮสต์เพลงหรือวิดีโอ ฟอนต์ Fredoka, Caveat, Nunito และ Noto Sans Thai ใช้ OFL-1.1 ผ่าน Fontsource ตรวจสิทธิ์เครื่องหมายการค้าก่อนนำไปใช้บริบทอื่น ดู license ของ dependency จาก package-lock.json และแพ็กเกจที่ติดตั้ง

ข้อมูลส่วนตัวอยู่ใน localStorage ที่คีย์ praew-plan, praew-passport และ journey-theme ส่วน arrival อยู่ใน sessionStorage โปสการ์ดและตั๋วส่งออกเป็น PNG ในเครื่อง ไม่มีระบบส่งข้อความ จองบัตร ตรวจการเข้าร่วม หากเพิ่มการโพสต์สาธารณะ ต้องจัดทำระบบกลั่นกรอง ป้องกันสแปม และปรับนโยบายข้อมูลก่อนเปิดรับ

## แนวทางออกแบบ

แยกเมนูเนื้อหาหลักกับเครื่องมือแฟนคลับตามแนวทาง [Emma](https://emmafans.vercel.app/planners) และ [Niya](https://little-nemo-of-niya.vercel.app/planner) ใช้ตัวอักษรปรับขนาดตามหน้าจอและยุบเมนูบนจอแคบ ใช้ native scrolling สำหรับสัมผัสและลดเอฟเฟกต์เมื่อผู้ใช้เลือก reduced motion แนวทางการเปลี่ยนมุมมองและภาพเลื่อนอ้างอิง [Codrops](https://tympanus.net/codrops/2022/10/05/on-scroll-animation-and-view-switch/) อ่านบทความได้แต่เบราว์เซอร์ทดสอบติดหน้าตรวจสอบ ไม่ได้ตรวจเดโมเหล่านั้นแบบโต้ตอบ

## จัดหมวดวิดีโอ

เปิดพรีวิวที่ http://localhost:3000 หรือพอร์ตที่ใช้งานจริง ในการทดสอบนี้ YouTube เล่นคลิปที่ฝังจาก localhost ได้ แต่แสดงข้อความว่าไม่พร้อมให้บริการเมื่อใช้ 127.0.0.1 แทน ข้อมูลส่วนตัวในเบราว์เซอร์จะแยกตามชื่อโฮสต์และพอร์ต

ช่วง Featured Music ใช้รายการ clips ที่มี release และแสดงเพลงล่าสุดก่อน เพิ่มคลิปแสดงสดหรือเวอร์ชันเต้นใน performances โดยให้ songId เท่ากับรหัส YouTube ของ MV และ id เป็นรหัสคลิปการแสดง ระบุวันที่เผยแพร่วิดีโอจริง

คลิป Introduction อยู่กับประวัติ ส่วน More with Praew ใช้ Official Content ล่าสุดสองคลิป หน้า /videos รวมทุกหมวดและค้นหาได้ ตัวเล่นสร้างเมื่อกดเล่น และใช้สถานะร่วมกันภายในหน้าเพื่อหยุดวิดีโอก่อนหน้าเมื่อเลือกอีกคลิป คลิก YouTube เพื่อเปิดที่ต้นทางหากคลิปฝังเล่นไม่ได้

แหล่งคลิปการแสดงจากช่อง BNK48 ได้แก่ [อยากจะไปกับเธอ](https://www.youtube.com/watch?v=A6DEbvOu_q8) และ [จะยังไงก็รักเธอ](https://www.youtube.com/watch?v=crvona55nVc)
