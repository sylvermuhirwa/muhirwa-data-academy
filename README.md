# Muhirwa Data Academy

Muhirwa Data Academy is an online learning platform that teaches practical data analytics, starting with Excel and SQL. It is free for now.

**Live site:** https://muhirwa-data-academy.vercel.app

## The problem

Data skills help people solve real problems in society, from managing money and services to making better decisions at work. Yet many young professionals in Rwanda who want these skills cannot get them. In-person training costs money and time, and not everyone can travel to attend it.

## What I built

I built a platform where a learner works through a course one module at a time. Each module has lessons with video, slides, reading and exercises, and ends with a final exam. Lessons open week by week so learners keep a steady pace, and the next module opens only after the learner passes the exam of the previous one. Practical projects use fictional cities, countries and businesses, so learners practise realistic situations. Inside each lesson, an AI tutor answers questions using that lesson's own notes and gives hints before answers. Visitors can try a small sample as a guest, and an instructor dashboard lets me add content and follow learner progress.

## How it works

The website is written in Next.js with TypeScript and Tailwind CSS. Supabase provides the database, login and file storage, Google Gemini powers the tutor, and Vercel hosts the site.

## Security and privacy

I designed the rules of the platform to be enforced in the database, not only on the screen, because hiding a button does not stop a determined user. The database decides who can open a lesson, when a module unlocks and whether an exam answer is correct. Learners can see only their own progress and results, and exam answers cannot be read from the browser. The tutor's API key stays on the server and checks the learner's access before answering. For privacy, I collect only a name, email, birth year and country, plus an optional city and photo.

## How it was built

I designed the product and decided every rule about how learners progress, how exams work and who can see what. I built it with an AI coding assistant (Claude) while learning the code along the way.

## What is next

Certificates, a custom domain with email, mobile money and card payments, and a Python course.

## Author

Muhirwa, Kigali, Rwanda
