# 01 · Context: the brief, the organiser, the rules

## The event

**SuperKreatives Buildathon 2026**, run on Unstop. Solo, 24-hour build sprint.

| Milestone | Time (IST) |
|---|---|
| Problem statement released | Sat 19 Dec 2026, 09:00 |
| Coding starts | Sat 19 Dec 2026, 10:00 |
| **Submission deadline** | **Sun 20 Dec 2026, 10:00** |
| Round 2: demo + technical discussion | Shortlisted candidates, after the deadline |
| Results | After Round 2 |

Source: https://unstop.com/hackathons/superkreatives-buildathon-superkreatives-1867890

## The problem statement (verbatim summary)

> Hiring teams get flooded with resumes and spend hours finding the few candidates worth talking to. Build an AI-powered HR agent that solves this end to end.

- **Core feature (main focus):** the agent takes in a batch of resumes, analyses them against the role, and surfaces the most promising candidates, **with clear reasoning for each pick**.
- **Additional feature:** given a Job Description (JD), the agent creates a **ready-to-publish job posting** and **recommends the best platforms** to post it on.
- **What they're looking for:** *"Don't just build a basic resume classifier. Think like a product builder. Understand the recruiter's real workflow first, then design your solution around it."*

## Who the organiser is (this matters more than anything else)

**SuperKreatives is a marketing agency for mortgage professionals.** They help loan officers and brokers build an online presence through social media, content and digital tools.

**This buildathon is a hiring process.** They are hiring an **AI-First Software Engineer** (full-time, remote). Their words: *"Instead of going through resumes, we want to see you build."* Their brief says the challenge is to *"understand a client brief from the mortgage and finance space and identify the real problem."*

What this tells us:

1. **The judges are our future team.** They'll judge us the way they'd judge a new hire: can this person ship, think about the product, and explain their code?
2. **Round 2 is a code walkthrough.** Every file must be something we can explain and defend. Simple, legible architecture beats clever architecture.
3. **Their world is mortgage + marketing.** A product that clearly understands mortgage hiring (loan officers, NMLS licensing, processors, underwriters) and is great at marketing copy (job posts per platform) will land hard.
4. **They are "AI-first."** They want to see disciplined AI engineering: structured outputs, guardrails against made-up content, evals, and an honest note on how AI tools were used.

## Their stated stack and skills

From the event page, they expect familiarity with:

- JavaScript/TypeScript, Node.js/Express, **MongoDB**/MySQL, REST APIs, GitHub
- Plus: WordPress, CI/CD, **LLM API experience**
- Building "websites, AI chatbots, agents" and "integrate APIs, a backend and a database. Deploy it and show it working live."

We match this: **TypeScript + Next.js (Node) + MongoDB + LLM API, deployed live.**

## Submission requirements (combined from the brief and the event page)

- [ ] **GitHub repo** with a working demo. *"All APIs must already be set up so it runs without extra setup."*
- [ ] **Live deployed URL** (they explicitly ask for a working product, deployed).
- [ ] **1–2 min demo video** presenting ourselves and the solution.
- [ ] **Brief explanation:** problem → solution → architecture.
- [ ] **A clear note on what we built ourselves vs. what was AI-generated.**
- [ ] **Original code only.** Copying = disqualification. Starter templates are allowed; fully pre-built solutions are not.
- [ ] All coding inside the 24-hour window. Planning before it is allowed.

## Rules to respect

- AI tools are allowed and encouraged. *"Just tell us how you used them."*
- Free tiers are enough; no paid APIs required.
- Submit before the deadline. Don't submit in the final minutes.

## Resources we have

- **LLM:** Adaption Labs API key (open-weight models). See [04-architecture.md](04-architecture.md#llm-adaption-labs).
- **Hosting:** Vercel (Hobby). **Database:** MongoDB Atlas (free M0).
- **Repo:** https://github.com/Junaid2-7777/clear-to-call (MIT).
