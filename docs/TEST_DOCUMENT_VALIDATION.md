# Validation Test Document

This document is intentionally full of problems for testing the validation system. Import it via the upload feature and run all universal checks against it.

---

## How to use

1. In the app, create a new document or open an existing one
2. Click **Import** and upload this `.md` file
3. Open the **Validation** tab in the right panel
4. Select all Universal checks (Placeholders & Stubs, Duplication Detection, Structural Issues, Incomplete Content, Tone Consistency)
5. Run validation
6. Verify: badges appear in outline, Go to buttons scroll + highlight, popover shows issue list

---

## Content to import

Copy everything below the line into a new markdown file and import it, OR paste it into a document's sections directly.

---

# Cloud Infrastructure Migration Plan

This document outlines the plan for migrating our on-premises infrastructure to cloud-based services. The migration will improve scalability, reduce operational costs, and enhance disaster recovery capabilities.

## Executive Summary

Our organization currently operates a legacy data center with approximately 200 physical servers. The total cost of ownership has increased by 35% over the past three years. This migration plan proposes moving all workloads to AWS over a 12-month period.

TODO: Add executive summary financial projections here.

The expected ROI is significant, with projected savings of $2.4 million annually after the migration is complete.

## Current Infrastructure Assessment

Our current infrastructure consists of the following components:

- 47 application servers running Red Hat Enterprise Linux
- 32 database servers (PostgreSQL and MySQL)
- 28 web servers running Nginx
- Lorem ipsum dolor sit amet, consectetur adipiscing elit
- 15 file storage servers with approximately 840TB of data
- 12 development/staging environment servers

The servers are housed in two data centers located in Dallas, TX and Newark, NJ. Average uptime over the past year has been 99.2%, which falls below our target SLA of 99.95%.

[INSERT NETWORK DIAGRAM HERE]

### Hardware Lifecycle

Most of the hardware is between 4 and 7 years old. Approximately 60% of the servers have reached end-of-life status from their manufacturers, meaning replacement parts are increasingly difficult to source. The annual hardware failure rate has increased from 2% to 8% over the past 18 months.

## Migration Strategy

### Phase 1: Assessment and Planning

The first phase involves a comprehensive assessment of all workloads. Each application will be categorized using the 6 Rs framework (Rehost, Replatform, Refactor, Repurchase, Retire, Retain). This phase is expected to take approximately 6 weeks.

TBD - Need to finalize the assessment criteria with the architecture team.

During this phase, we will also establish the cloud landing zone, including VPC configuration, IAM policies, and networking setup.

### Phase 2: Foundation Setup

The foundation phase involves setting up the core cloud infrastructure. This includes:

1. VPC and subnet configuration across three availability zones
2. Transit gateway connections to on-premises network
3. IAM role hierarchy and permission boundaries
4. Logging and monitoring infrastructure (CloudWatch, CloudTrail)
5. [PLACEHOLDER: Security tooling details]

This foundation will support all subsequent migration waves.

### Phase 3: Migration Waves

Migration will occur in five waves, prioritized by business criticality and technical complexity:

**Wave 1: Development and Staging Environments**
These environments are low-risk and provide an opportunity to validate our migration procedures. We expect to complete this wave in 3 weeks.

**Wave 2: Internal Tools and Non-Critical Applications**
Internal wikis, project management tools, and other non-customer-facing applications. These are low-risk and provide an opportunity to validate our migration procedures. Estimated timeline: 4 weeks.

**Wave 3: Customer-Facing Web Applications**
This wave includes our primary customer portal and API gateway. We will use a blue-green deployment strategy to minimize downtime. Estimated timeline: 6 weeks.

**Wave 4: Database Migration**
Database migration is the most complex phase. We will use AWS DMS for online replication. XXX needs more detail on the cutover procedure. Each database will be migrated individually with a maximum downtime window of 4 hours.

**Wave 5: Final Workloads and Decommission**
Remaining workloads will be migrated and the on-premises data centers will be decommissioned.

## Security and Compliance

Security is paramount throughout the migration. All data in transit will be encrypted using TLS 1.3, and all data at rest will be encrypted using AES-256. We will maintain compliance with SOC 2 Type II, HIPAA, and PCI DSS requirements throughout the migration.

### Access Control

We will implement a zero-trust security model with the following components:

- Multi-factor authentication for all administrative access
- Just-in-time privileged access management
- Network segmentation using security groups and NACLs
- Continuous monitoring and anomaly detection

FIXME: Need to add the incident response procedure for cloud-specific threats.

### Data Protection

All sensitive data will be classified according to our data classification policy. PII and PHI data will receive additional protections including field-level encryption and audit logging. We will use AWS KMS for key management with customer-managed keys.

## Cost Analysis

The following table summarizes the expected costs:

| Category | Current Annual Cost | Projected Cloud Cost | Savings |
|----------|-------------------|---------------------|---------|
| Compute | $1,200,000 | $780,000 | $420,000 |
| Storage | $450,000 | $290,000 | $160,000 |
| Network | $180,000 | $210,000 | -$30,000 |
| Personnel | $2,100,000 | $1,800,000 | $300,000 |
| Facilities | $600,000 | $0 | $600,000 |

Note: Cloud costs include reserved instance pricing for a 3-year commitment.

### Total Cost of Ownership

Over a five-year period, the total cost of ownership for cloud infrastructure is projected to be $14.4 million, compared to $22.65 million for maintaining the current on-premises setup. This represents a savings of approximately 36%.

The expected ROI is significant, with projected savings of $2.4 million annually after the migration is complete.

## Risk Management

### Identified Risks

1. **Data loss during migration** - Mitigated by comprehensive backup strategy and validation procedures
2. **Extended downtime** - Mitigated by phased approach and rollback procedures
3. **Cost overrun** - Mitigated by detailed budgeting and regular cost reviews
4. **Skills gap** - Mitigated by training program and managed services partnerships
5. **Vendor lock-in** - [TODO: Add mitigation strategy]

### Contingency Plan

In the event of a critical failure during migration, we will execute the following rollback procedure:

1. Stop all migration activities immediately
2. Verify on-premises systems are still operational
3. Redirect traffic back to on-premises infrastructure
4. Conduct root cause analysis
5. ...

The contingency plan needs to be tested quarterly. Etc.

## Timeline and Milestones

| Phase | Start Date | End Date | Status |
|-------|-----------|---------|--------|
| Assessment | Q1 2025 | Q1 2025 | Not Started |
| Foundation | Q2 2025 | Q2 2025 | Not Started |
| Wave 1 | Q2 2025 | Q3 2025 | Not Started |
| Wave 2 | Q3 2025 | Q3 2025 | Not Started |
| Wave 3 | Q3 2025 | Q4 2025 | Not Started |
| Wave 4 | Q4 2025 | Q1 2026 | Not Started |
| Wave 5 | Q1 2026 | Q2 2026 | Not Started |

## Stakeholder Communication

Regular communication with stakeholders is essential for the success of this migration. We will provide:

- Weekly status reports to the steering committee
- Monthly town halls for all affected teams
- Real-time dashboards showing migration progress
- Dedicated Slack channel for questions and updates

## Training and Knowledge Transfer

A comprehensive training program will be developed to ensure all team members are proficient with the new cloud infrastructure:

- AWS Solutions Architect certification for 10 senior engineers
- AWS Developer Associate certification for all development team members
- Hands-on workshops for operations team
- Documentation and runbook creation

The training program is critical to the long-term success of the migration. Without adequate training, the team will not be able to effectively manage and optimize the cloud infrastructure, which could lead to increased costs and reduced reliability.

A comprehensive training program will be developed to ensure all team members can work effectively with cloud services. This includes AWS certifications for senior engineers and hands-on labs for the broader team.

## Conclusion

This migration represents a significant undertaking but is essential for the long-term viability of our technology infrastructure. By following this phased approach, we can minimize risk while achieving the benefits of cloud computing.

Need to add final sign-off section.
