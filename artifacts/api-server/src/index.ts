
import app from "./app";
import { logger } from "./lib/logger";
import { db, jobsTable } from "@workspace/db";
import { sql } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function seedIndianJobs() {
  try {
    // Only seed when the table is empty: never delete existing jobs on restart
    const existing = await db
      .select({ count: sql`count(*)` })
      .from(jobsTable);
    if (Number(existing[0]?.count ?? 0) > 0) {
      logger.info("Jobs already present; demo seed skipped");
      return;
    }

    await db.insert(jobsTable).values([
      {
        title: "Demo Job Onsite",
        company: "Demo Corp",
        location: "Bangalore, India",
        workMode: "onsite",
        experienceLevel: "Entry-level",
        salaryMin: 500000,
        salaryMax: 800000,
        salaryCurrency: "INR",
        description: "This is a demo onsite job.",
        skills: ["Demo"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Demo Job Hybrid",
        company: "Demo Corp",
        location: "Hyderabad, India",
        workMode: "hybrid",
        experienceLevel: "Mid-level",
        salaryMin: 800000,
        salaryMax: 1200000,
        salaryCurrency: "INR",
        description: "This is a demo hybrid job.",
        skills: ["Demo"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Demo Job WFH",
        company: "Demo Corp",
        location: "Remote, India",
        workMode: "remote",
        experienceLevel: "Senior",
        salaryMin: 1200000,
        salaryMax: 1800000,
        salaryCurrency: "INR",
        description: "This is a demo work-from-home job.",
        skills: ["Demo"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Frontend Developer",
        company: "TechStart India",
        location: "Bangalore, India",
        workMode: "hybrid",
        experienceLevel: "Mid-level",
        salaryMin: 800000,
        salaryMax: 1400000,
        salaryCurrency: "INR",
        description: "React, TypeScript, Next.js frontend role.",
        skills: ["React", "TypeScript", "Next.js"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: true,
        postedAt: new Date(),
      },
      {
        title: "Backend Engineer",
        company: "CloudSystems",
        location: "Hyderabad, India",
        workMode: "remote",
        experienceLevel: "Mid-level",
        salaryMin: 900000,
        salaryMax: 1500000,
        salaryCurrency: "INR",
        description: "Node.js, PostgreSQL, AWS backend position.",
        skills: ["Node.js", "PostgreSQL", "AWS"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Full Stack Developer",
        company: "WebSolutions",
        location: "Pune, India",
        workMode: "onsite",
        experienceLevel: "Entry-level",
        salaryMin: 600000,
        salaryMax: 1000000,
        salaryCurrency: "INR",
        description: "MERN stack full stack developer role.",
        skills: ["MongoDB", "Express", "React", "Node.js"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Mobile App Developer",
        company: "AppWorks",
        location: "Bangalore, India",
        workMode: "hybrid",
        experienceLevel: "Mid-level",
        salaryMin: 900000,
        salaryMax: 1600000,
        salaryCurrency: "INR",
        description: "React Native and Flutter mobile development.",
        skills: ["React Native", "Flutter", "iOS", "Android"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: false,
        isHot: true,
        postedAt: new Date(),
      },
      {
        title: "DevOps Engineer",
        company: "InfraCloud",
        location: "Remote, India",
        workMode: "remote",
        experienceLevel: "Senior",
        salaryMin: 1500000,
        salaryMax: 2500000,
        salaryCurrency: "INR",
        description: "Kubernetes, Docker, CI/CD pipeline management.",
        skills: ["Kubernetes", "Docker", "Jenkins", "AWS"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Data Scientist",
        company: "AI Labs",
        location: "Bangalore, India",
        workMode: "hybrid",
        experienceLevel: "Mid-level",
        salaryMin: 1000000,
        salaryMax: 1800000,
        salaryCurrency: "INR",
        description: "Machine learning, Python, data analysis role.",
        skills: ["Python", "Machine Learning", "SQL", "Pandas"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "QA Automation Engineer",
        company: "TestPro",
        location: "Chennai, India",
        workMode: "onsite",
        experienceLevel: "Entry-level",
        salaryMin: 500000,
        salaryMax: 900000,
        salaryCurrency: "INR",
        description: "Selenium, Playwright, test automation position.",
        skills: ["Selenium", "Playwright", "JavaScript", "Testing"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "UI/UX Designer",
        company: "DesignStudio",
        location: "Remote, India",
        workMode: "remote",
        experienceLevel: "Mid-level",
        salaryMin: 700000,
        salaryMax: 1300000,
        salaryCurrency: "INR",
        description: "Figma, user research, product design role.",
        skills: ["Figma", "UX Design", "User Research", "Prototyping"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: true,
        postedAt: new Date(),
      },
      {
        title: "Product Manager",
        company: "GrowFast",
        location: "Bangalore, India",
        workMode: "hybrid",
        experienceLevel: "Senior",
        salaryMin: 1800000,
        salaryMax: 3000000,
        salaryCurrency: "INR",
        description: "Product strategy, roadmap, stakeholder management.",
        skills: ["Product Strategy", "Agile", "Jira", "Analytics"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: false,
        isHot: false,
        postedAt: new Date(),
      },
      {
        title: "Cloud Architect",
        company: "ScaleCloud",
        location: "Remote, India",
        workMode: "remote",
        experienceLevel: "Senior",
        salaryMin: 2000000,
        salaryMax: 3500000,
        salaryCurrency: "INR",
        description: "Azure, GCP, cloud architecture and migration.",
        skills: ["Azure", "GCP", "Cloud Architecture", "Terraform"],
        source: "Demo",
        applyUrl: "https://example.com",
        isNew: true,
        isHot: false,
        postedAt: new Date(),
      },
    ]);

    logger.info("Seeded 13 demo jobs");
  } catch (err) {
    logger.warn({ err }, "Job seed skipped or failed");
  }
}

app.listen(port, async (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  const mainAdminConfigured = Boolean(process.env.MAIN_ADMIN_CLERK_ID);
  logger.info(
    { mainAdminConfigured },
    mainAdminConfigured ? "Main Admin access: ok" : "Main Admin not configured"
  );

  await seedIndianJobs();
});