# Relok8 terms and launch legal audit

**Prepared:** 16 December 2026
**Scope:** relok8.online marketplace, relok8.io tenancy workspace, relok8.tech public and developer site
**Status:** Product and source review only; not a legal opinion or launch approval.

## Finding that blocks publication

The product owner confirmed that the operator has not yet been registered. The repository and existing legal pages name only “Relok8” and do not supply a confirmed contracting-party name, legal form, business address, register and number, NIP/VAT details, or telephone number. Do not invent these details or publish the new Terms as final. Before any consumer commits to a service, Polish consumer law requires identification and contact information, including the trader’s identifying details and business address. The separate Privacy Policy also lacks the actual controller identity required for its role as a data-protection notice.

The Terms page now presents a bilingual pre-launch draft and calls out the missing operator data. It is intentionally not an effective or accept-ready contract. The draft must be completed from the eventual operator’s verified registration records and reviewed by qualified Polish counsel before it is treated as final.

## Product facts checked in the repository

- Marketplace users can browse, save, message, submit a takeover request, invite a landlord, and record approval and handover steps.
- Listings and user messages are participant-supplied. Existing verification does not establish legal identity, ownership, listing authority, document validity, landlord consent, or payment.
- Relok8 OS has tenancy, maintenance, document, and payment-ledger interfaces. A ledger entry is a record, not proof of money received.
- `convex/payments.ts` fails closed while checkout is disabled. The code does not charge, hold, capture, or refund money.
- The pricing configuration contains a proposed 49 PLN one-off tenant fee and 49 PLN monthly landlord fee. Product pages should not imply these can currently be paid through Relok8. If activated later, price, VAT, payer, trigger, duration, cancellation, refund/withdrawal information, and recurring-payment consent must be settled first.
- Onlo is an informational and drafting assistant, not a basis for an automated housing eligibility decision.
- Public “available”, “verified”, “persistent Property DNA”, and roadmap claims must match each feature’s actual status and checks.

## Material product and legal gaps for launch

1. **Operator details and contract flow:** select and register the operating person or entity; add full legal and contact details; establish when and how users receive and accept a versioned set of Terms. The electronic-services rules require Terms to be available before the service contract. The consumer information and any paid checkout flow must be disclosed before the user commits.
2. **Privacy notice:** identify the actual data controller and accurately state purposes, legal bases, recipients, retention, rights, and contact route. Verify that every published privacy contact mailbox is monitored. Do not collect account data on the assumption that the brand itself is the controller.
3. **Marketplace participant status:** obtain a Polish/EU legal assessment of whether Relok8 allows consumers to conclude distance contracts with trader landlords. If the marketplace rules apply, the product may need to collect and display trader status and trader contact/identification details, and give the required information about the platform’s role. The current listing flow has no explicit trader-status field; Terms text cannot supply missing per-listing information.
4. **Illegal-content notices and moderation:** a listing report exists, but the in-product form currently requires sign-in. Keep a usable route for non-account notices (the public contact email is shown in the draft) and implement a documented review, reasons, and appeal process. Confirm the exact Digital Services Act obligations, including size-based exemptions, with counsel.
5. **Consumer complaints and withdrawal:** before any paid consumer flow, define who provides each digital service, its duration, price including tax, cancellation process, complaint response, applicable withdrawal instructions/form, and statutory conformity remedies. Do not enable billing until those steps and refund handling exist.
6. **Landlord billing and payments:** the future monthly fee needs explicit recurring-consent language and cancel/end-of-tenancy handling. Rent and deposits remain between participants unless a licensed payment provider arrangement is separately agreed and reviewed. Do not describe Relok8 as escrow or a payment service on the basis of a ledger.
7. **Lease and consumer classification:** have Polish counsel review the exact lease-assignment, assumption-of-debt, sublease, and replacement scenarios against user flows and templates. “Landlord consent” and contract form depend on the actual transaction; the Terms avoid saying every handover is the same legal instrument.
8. **Tax reporting:** assess whether DAC7/platform-operator due diligence and reporting applies to the actual marketplace activity and to which users. The answer depends on what the platform facilitates and the operator’s role.
9. **AI and high-impact decisions:** prohibit relying solely on Onlo or automated output to decide housing access. Keep meaningful human review and a route to correct inaccurate user/listing data. Review AI Act applicability against the final AI features and decisions.
10. **Developer portal:** publish API-specific terms, acceptable-use limits, security and credential rules, data-processing allocation, rate limits, incident handling, and termination before allowing production integrations.

## Primary legal sources used

- Poland, [Act on Providing Services by Electronic Means (current consolidated text; ELI)](https://eli.gov.pl/api/acts/DU/2024/1513/text/U/D20241513Lj.pdf), including Article 8 on making the service terms available before the service contract.
- Poland, [Consumer Rights Act, consolidated text Dz.U. 2026 poz. 1244 (ELI)](https://eli.gov.pl/api/acts/DU/2026/1244/text/U/D20261244Lj.pdf), including distance-contract information, withdrawal rules, and the chapter on digital content and digital services.
- EU, [Digital Services Act, Regulation (EU) 2022/2065 (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2022/2065/oj/eng), especially Articles 14 and 16–17 for terms and notices/reasons, and Articles 30–32 where the platform allows consumer distance contracts with traders. Applicability and micro/small-provider exemptions require classification.
- EU, [Consumer Rights Directive 2011/83/EU (EUR-Lex)](https://eur-lex.europa.eu/eli/dir/2011/83/oj/eng), as amended, including marketplace pre-contract disclosures; Polish implementation controls for Polish consumer contracts.
- EU, [General Data Protection Regulation (EU) 2016/679 (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng), Article 13 for controller identity and collection-time privacy information.
- Poland, [Civil Code, consolidated text Dz.U. 2024 poz. 1061 (ELI)](https://eli.gov.pl/api/acts/DU/2024/1061/text.pdf), Article 519 onward for assumption of debt and required creditor consent/form in that transaction type. This is not a conclusion that every lease takeover is an assumption of debt.
- EU, [DAC7 Directive (EU) 2021/514 (EUR-Lex)](https://eur-lex.europa.eu/eli/dir/2021/514/oj/eng), for counsel’s platform-operator reporting assessment.
- EU, [AI Act, Regulation (EU) 2024/1689 (EUR-Lex)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng), for a feature-specific review of any AI used in housing-related decisions.

## Release checklist

- Fill the highlighted operator details from a verified registry extract or other official records.
- Align the Terms, Privacy Policy, fee screens, account-creation flow, report route, and actual product behavior.
- Obtain Polish legal review of the final English and Polish texts and of the trader/private-landlord marketplace classification.
- Publish a versioned, downloadable copy and record the version accepted where acceptance is required.
- Keep payment checkout disabled until the paid-service, tax, consumer-rights, payment-provider, refund, and recurring-consent work is complete.
