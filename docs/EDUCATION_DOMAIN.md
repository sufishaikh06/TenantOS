# Domain Research: Education B2B SaaS Workspace

**Prepared By:** Sufi Shaikh (Team Lead)  
**Domain Category:** Education & EdTech Operations  
**Benchmark Companies (Mock Tenants):** PhysicsWallah (`pw.localhost`), Unacademy (`unacademy.localhost`)  

---

## 1. Domain Overview
Education organizations manage hundreds of parallel live batches, faculty schedules, and assessment calendars across multiple cities and online cohorts. Within **TenantOS**, an Education tenant receives an isolated database and white-labeled workspace where academic operations teams coordinate courses, educators, and mock test pipelines without data overlap between competing institutes.

---

## 2. Core Workspace Features (4 Key Modules)

1. **Batch & Cohort Management**
   - Create, schedule, and monitor active academic batches (e.g., *JEE Lakshya 2027*, *GATE CS Crash Course*).
   - Track batch status (`Upcoming`, `Active`, `Completed`), target exam category, and enrolled student capacity.
2. **Faculty & Mentor Directory**
   - Manage educator profiles, assigned subjects, weekly lecture hours, and onboarding status.
   - Assign lead instructors and doubt-solving mentors to specific batches.
3. **Test Series & Assessment Planner**
   - Schedule weekly mock tests, track syllabus coverage, and monitor paper-setting status (`Draft`, `Reviewed`, `Published`).
   - Record participation counts and average test completion rates.
4. **Academic Operations & Doubt SLA Tracker**
   - Monitor daily live class completion, pending student doubt tickets, and average resolution turnaround time across batches.

---

## 3. Role-Based Access Control (`Admin` vs. `Manager`)

| Permission / Capability | Admin (Academic Director / Founder) | Manager (Batch Coordinator) |
| :--- | :---: | :---: |
| Create / Edit / Delete Batches | Yes | Yes |
| Assign Faculty & Schedule Tests | Yes | Yes |
| View Academic SLA & Analytics | Yes | Yes |
| Invite / Remove Managers | Yes | No |
| Customize White-Label Logo & Colors | Yes | No |
| View API Usage & Stripe Metered Billing | Yes | No |

---

## 4. Sample Mock Data Schema (For Tenant DB Seeding)

When a new company selects **Education** during signup, its isolated database is seeded with sample records following this structure:

```json
{
  "tenant": {
    "name": "PhysicsWallah",
    "subdomain": "pw",
    "domain": "Education",
    "theme": {
      "primaryColor": "#223A5E",
      "brandName": "PW Academic Ops"
    }
  },
  "sampleBatches": [
    {
      "code": "LAKSHYA-JEE-27",
      "title": "Lakshya JEE Advanced 2027",
      "leadFaculty": "Prof. R. K. Verma",
      "enrolledStudents": 1420,
      "status": "Active"
    },
    {
      "code": "GATE-CS-2027",
      "title": "Parakram GATE Computer Science",
      "leadFaculty": "Dr. Neha Kulkarni",
      "enrolledStudents": 860,
      "status": "Upcoming"
    }
  ]
}
