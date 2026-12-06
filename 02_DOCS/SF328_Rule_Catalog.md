# SF328 Interactive v1.0.0: rule catalog

Generated from `SF328_Interactive_v1.0.0.HTM` by `02_DOCS/make_rule_catalog.py`. Do not edit by hand; CI fails if this file and the build disagree.

Form: SF 328 (Rev. 7/2026). 77 rules: 43 errors, 29 warnings, 5 notes.

- **Error**: the record cannot be marked signed, and an export is named `_DRAFT`.
- **Warning**: shown until fixed or marked reviewed with a note, which is kept on the record.
- **Note**: information only.

Each rule's reason and reference are the text the tool shows beside the finding. Read them against the SF 328 and its instructions; a rule that says more than its reference supports is a defect, even though nothing fails.

## Rules

### Organization

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| ORG-01 | Error | Legal name entered | The certification prints it as the typed name of the contractor, and the Statement of Full Disclosure prints it as the contractor legal name. | SF 328 certification block |
| ORG-02 | Error | Address entered | The certification block has an address line. | SF 328 certification block |
| ORG-04 | Error | CAGE code is five letters or digits | A CAGE code is exactly five characters. | SAM CAGE format |
| ORG-03 | Warning | CAGE code entered | The Statement of Full Disclosure asks for it, and DCSA files by it. | SF 328 page 8 |
| ORG-05 | Warning | Organization type chosen | Questions 5 and 7 ask more of academic institutions and non-profits; the tool can only prompt for those items if it knows. | SF 328 (Rev. 7/2026) instructions, Questions 5 and 7 |
| ORG-06 | Warning | Nature of business described | Page 8 asks for the nature of the organization’s products or services for every Statement of Full Disclosure. | SF 328 page 8 |

### Submission

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| SUB-01 | Error | Reason for this submission chosen | The reason decides what else the form needs: a material change must be explained, an annual certification refers to the earlier form. | SF 328 (Rev. 7/2026) instructions, Annual Certification and Material Change |
| SUB-02 | Error | Material change explained | Organizations reporting a material change must include a complete explanation of how foreign ownership, control or influence has changed since the last submission. | SF 328 (Rev. 7/2026) instructions, Material Change |
| SUB-04 | Error | Consolidated form lists what it covers | A consolidated SF 328 from the highest cleared entity has to say which subsidiaries, branches and divisions it covers. | DCSA SF 328 job aid (consolidated forms) |
| SUB-03 | Warning | Earlier SF 328 dated | A material change, annual certification or renewal refers back to the form it updates. | SF 328 (Rev. 7/2026) instructions, Annual Certification and Material Change |
| SUB-05 | Warning | Annual certification confirms nothing changed | Annual certification affirms that previously submitted responses have not changed. If they have, it is a material change instead. | SF 328 (Rev. 7/2026) instructions, Annual Certification |

### Answers

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| ANS-01 | Error | Every question answered | Failure to answer all questions may serve as a basis for denial or revocation of clearance. | SF 328 penalty notice |
| ANS-02 | Error | No question left “Not sure” | The form is certified under 18 U.S.C. § 1001. Settle each open question before anyone signs. | SF 328 penalty notice; 18 U.S.C. § 1001 |
| ANS-03 | Error | Every Yes says why | Each Yes needs a full statement in Remarks or an attachment; a bare Yes is incomplete. | SF 328 (Rev. 7/2026) instructions |

### Supporting items

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| ANS-05 | Error | “Any response” items addressed | Questions 4 and 7 ask for information whatever the answer: governance excerpts for Question 4, the overall foreign share of income for Question 7. | SF 328 (Rev. 7/2026) instructions, Questions 4 and 7 |
| DOC-01 | Error | Supporting documents named and dated | All responses referencing supporting documentation must include the name and date of the document. | SF 328 (Rev. 7/2026) instructions, NOTE |
| ANS-04 | Warning | Every supporting item addressed | SF 328s not addressing the mandatory items in the instructions are treated as incomplete and could lengthen processing. | SF 328 (Rev. 7/2026) instructions |
| DOC-02 | Warning | Documents say what they support | A document not linked to any item does not count toward the checklist, and a reviewer cannot tell why it is attached. | SF 328 (Rev. 7/2026) instructions |

### Data

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| DATA-01 | Error | Numbers are numbers, percentages 0–100 | A percentage the tool cannot read cannot be cross-checked, and one over 100 is a typing error. | Tool data check |
| DATE-01 | Error | Dates are real and not in the future | A certification, witness or document date that has not happened yet cannot be true. | Tool data check |
| FIT-01 | Warning | Text fits its box on the form | Only Remarks grows. The other boxes are a fixed size, and Acrobat cuts off text that does not fit. The limits are estimates: open the export and look, and move the rest to Remarks or a continuation sheet. | SF 328 form layout |

### Question 1

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q1-01 | Error | A foreign owner of 5% or more makes Question 1 Yes | Question 1 is Yes when any foreign person owns, beneficially owns or subscribes to 5% or more of any class, directly or indirectly. | SF 328 Question 1 |
| Q1-02 | Error | Same-country holdings are added together | Holdings of 5% or more in aggregate by foreign persons from the same country, or within affiliated entities, count toward Question 1. | SF 328 (Rev. 7/2026) instructions, Question 1 |
| Q1-04 | Error | Ownership adds up to 100% or less | Equity or voting totals over 100% mean a percentage was mistyped or double-counted. | Tool data check |
| Q1-03 | Warning | A Yes names the foreign owners | The instructions ask for each owner by name, citizenship and percentage. | SF 328 (Rev. 7/2026) instructions, Question 1 |
| Q1-05 | Warning | Owners listed are foreign | This table is for foreign persons. A U.S. citizen who is a dual national is a U.S. person; an entity controlled by a foreign person is itself foreign. | 31 CFR 800.224 (as used by the form) |
| Q1-06 | Note | Private funds may report directly | A private fund that will not disclose its investors to you may send them directly to your CSA point of contact. | SF 328 (Rev. 7/2026) instructions, Question 1 NOTE |

### Question 2

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q2-01 | Error | A holding of 10% or more makes Question 2 Yes | Question 2 is Yes when the organization owns 10% or more of any foreign interest, directly or through subsidiaries or affiliates. | SF 328 Question 2 |
| Q2-02 | Error | Technology sharing with a joint venture partner makes Question 5 Yes | The instructions say a technology or intellectual property sharing agreement with a foreign joint venture partner, formal or not, requires an affirmative Question 5. | SF 328 (Rev. 7/2026) instructions, Question 2 NOTE |
| Q2-03 | Warning | A Yes lists the foreign interests | The instructions ask for each foreign interest by name, country, owner and percentage. | SF 328 (Rev. 7/2026) instructions, Question 2 |
| Q2-04 | Warning | A 10% foreign interest usually belongs in Question 5 | Question 5 explicitly reaches subsidiaries and interests in which the organization owns 10% or more. | SF 328 (Rev. 7/2026) instructions, Question 5 |
| Q2-05 | Warning | Joint ventures name their purpose and controlling partner | For each foreign joint venture the instructions ask for its purpose and the controlling partner. | SF 328 (Rev. 7/2026) instructions, Question 2 |

### Question 3

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q3-01 | Error | A foreign person in management makes Question 3 Yes | Question 3 is Yes when any foreign person serves on the governing body or holds a management position. | SF 328 Question 3 |
| Q3-02 | Error | Clearance or exclusion status for each foreign manager | The instructions ask for each foreign person’s personnel security clearance or exclusion status. | SF 328 (Rev. 7/2026) instructions, Question 3; 32 CFR 117.7(c) |
| Q3-05 | Error | A foreign national in Question 8 is in management | Question 8 is about people holding management positions; one who is not a U.S. citizen is a foreign person in management. | SF 328 Questions 3 and 8 |
| Q3-03 | Warning | A Yes names the person | The instructions ask for each foreign person by name, title, roles, citizenship and immigration status. | SF 328 (Rev. 7/2026) instructions, Question 3 |
| Q3-04 | Warning | A foreign officer or director usually has decision authority | Question 4 covers the power to direct decisions or activities; most management positions carry some. | SF 328 Questions 3 and 4 |
| Q3-06 | Warning | People listed are foreign | This table is for foreign persons. A dual national with U.S. citizenship is a U.S. person. | SF 328 Question 3 |

### Question 4

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q4-01 | Error | Listed control rights make Question 4 Yes | Question 4 is Yes if the power exists, whether or not exercised. | SF 328 Question 4 |
| Q4-02 | Error | Board, veto or appointment rights make Question 4 Yes | A foreign owner’s right to appoint a director or veto decisions is the power Question 4 asks about, exercised or not. | SF 328 (Rev. 7/2026) instructions, Question 4 NOTE |
| Q4-03 | Error | A foreign voting majority makes Question 4 Yes | A holder of more than half the votes can control the election of the governing body. | SF 328 Question 4 |
| Q4-04 | Error | A lender’s right to take operational control makes Question 4 Yes | Power that may be invoked by contractual arrangement counts, whether or not exercised. | SF 328 (Rev. 7/2026) instructions, Questions 4 and 6 |
| Q4-05 | Warning | A Yes says who holds the power | The instructions ask for each foreign person with the power, their authorities and whether they act alone. | SF 328 (Rev. 7/2026) instructions, Question 4 |

### Question 5

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q5-01 | Error | Listed arrangements make Question 5 Yes | Question 5 is Yes for any contract, agreement, understanding, grant, side letter or arrangement with a foreign person. | SF 328 Question 5 |
| Q5-02 | Error | Suppliers on U.S. Government work are fully identified | Every foreign supplier used on U.S. Government contracts, and every foreign provider of a service that substantially aids operations, must be fully identified, even when the rest is summarized. | SF 328 (Rev. 7/2026) instructions, Question 5 |
| Q5-03 | Warning | Foreign revenue implies an arrangement | Income from a foreign person almost always rests on a contract, agreement or understanding. | SF 328 Questions 5 and 7 |
| Q5-04 | Warning | A foreign lender is an arrangement | Question 5 explicitly lists financial institutions. | SF 328 (Rev. 7/2026) instructions, Question 5 |
| Q5-05 | Warning | A Yes lists the arrangements | The instructions ask for each foreign person, or a generalized statement by country for many small non-defense involvements. | SF 328 (Rev. 7/2026) instructions, Question 5 |
| Q5-06 | Note | Export-controlled work needs export-compliance detail | For export-controlled technology, foreign contractors must also describe export compliance and any known violations. | SF 328 (Rev. 7/2026) instructions, Question 5 |
| Q5-07 | Note | Many small involvements can be summarized | Where there are many involvements that are not defense or nuclear related and are each under 5% of gross income, a generalized statement by country is allowed. | SF 328 (Rev. 7/2026) instructions, Question 5 |

### Question 6

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q6-01 | Error | Listed foreign debt makes Question 6 Yes | Question 6 is Yes for any indebtedness, liability or obligation to a foreign person, as borrower, surety, guarantor or otherwise. | SF 328 Question 6 |
| Q6-02 | Error | Three years of total assets and liabilities | A Yes to Question 6 needs total assets and total liabilities for the last 3 fiscal years, or every year the organization has existed. | SF 328 (Rev. 7/2026) instructions, Question 6 |
| Q6-03 | Error | Bankruptcy question answered | A Yes to Question 6 must say whether any entity in the organization filed bankruptcy in the past 5 years. | SF 328 (Rev. 7/2026) instructions, Question 6 |
| Q6-04 | Warning | Conversion would create foreign ownership | Convertible debt that would give a foreign person 5% or more on conversion bears on Question 1 and must state the percentage. | SF 328 (Rev. 7/2026) instructions, Question 6 |
| Q6-05 | Warning | Defaults are described | For loans in default the instructions ask for dates and descriptions of litigation, supplemental agreements and continuing obligations. | SF 328 (Rev. 7/2026) instructions, Question 6 |
| Q6-06 | Warning | A Yes lists the creditors | The instructions ask to whom the organization is indebted or liable, and what collateral was pledged. | SF 328 (Rev. 7/2026) instructions, Question 6 |
| Q6-07 | Note | Debt to foreign-controlled U.S. lenders counts | Question 6 must be answered Yes if the debt is with a U.S. entity owned or controlled by a foreign person. | SF 328 (Rev. 7/2026) instructions, Question 6 NOTE |

### Question 7

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q7-01 | Error | A single foreign source of 5% or more makes 7a Yes | 7a is Yes when any single foreign person provided 5% or more of total revenue, net income, tuition, gifts or endowments. | SF 328 Question 7a |
| Q7-02 | Error | A Yes to 7a names the 5% source | The instructions ask to identify any single foreign source of 5% or more. | SF 328 (Rev. 7/2026) instructions, Question 7 |
| Q7-03 | Error | Foreign revenue of 15% or more makes 7b Yes | 7b is Yes when foreign persons together provided 15% or more. | SF 328 Question 7b |
| Q7-04 | Error | A Yes to 7b is supported by the total | A Yes to 7b with a stated foreign share under 15% contradicts itself. | SF 328 Question 7b |
| Q7-05 | Error | The total covers the listed sources | The overall foreign share cannot be smaller than the sources listed under it. | Tool data check |
| Q7-06 | Warning | Fiscal year identified | Question 7 is about the last fiscal year; say which one. | SF 328 Question 7 |

### Question 8

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q8-01 | Error | Listed people make Question 8 Yes | Question 8 is Yes when anyone in a management position holds a position with, consults for or represents a foreign person. | SF 328 Question 8 |
| Q8-03 | Error | Statement of Full Disclosure complete | Every box on pages 7 and 8 is asked of each person; a blank box is an incomplete statement. | SF 328 pages 7–8 |
| Q8-04 | Error | Status and citizenship for each person | The instructions ask for name, title, citizenship, immigration status, and clearance or exclusion status. | SF 328 (Rev. 7/2026) instructions, Question 8 |
| Q8-02 | Warning | A Yes names each person | Each person needs a Statement of Full Disclosure of Foreign Affiliations. | SF 328 pages 7–8 |
| Q8-05 | Note | One statement per person | The form holds one Statement of Full Disclosure. The official export carries the first person; export the others from their cards. | SF 328 pages 7–8 |

### Question 9

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| Q9-01 | Error | A Yes to Question 9 is described | The instructions ask for each foreign involvement in detail. | SF 328 (Rev. 7/2026) instructions, Question 9 |
| Q9-02 | Warning | A registered foreign agent bears on Question 9 | Registration as an agent of a foreign government under 18 U.S.C. § 219 is information about foreign influence. | 18 U.S.C. § 219; SF 328 Question 9 |
| Q9-03 | Warning | Registration details given | Page 8 asks for details when the answer is Yes. | SF 328 page 8 |

### Certification

| ID | Severity | Rule | Why | Reference |
|---|---|---|---|---|
| CERT-01 | Error | Authorized representative named | The form is signed by someone with authority to bind the organization, and their name and title print under the signature. | SF 328 certification block |
| CERT-02 | Error | Authority to bind confirmed | The signer certifies they were duly appointed to the position and have authority to bind the business entity. | SF 328 certification |
| CERT-04 | Error | The witness is not the signer | A witness personally observes someone else sign. | SF 328 witness NOTE |
| CERT-05 | Error | The witness is not the Government representative | The witness cannot be the same person who accepts the form as the Government representative. | SF 328 witness NOTE |
| CERT-03 | Warning | Witness identified | A witness must personally watch the representative sign, and their name is typed or printed under their signature. | SF 328 witness NOTE |
| CERT-06 | Warning | Witness date matches the date certified | The witness watches the signing, so the two dates are normally the same. | SF 328 witness NOTE |

## Supporting items each question asks for

ANS-04 (warning) and ANS-05 (error) check these. An item is addressed by a linked document, by a complete table in the tool, or by ticking Addressed. Items marked *any answer* are asked for whatever the answer is.

### Question 1: Foreign ownership of 5% or more

| Item | Short name | Asked for | When |
|---|---|---|---|
| 1-a | Agreements | Every shareholder, member, partner, investor or subscription agreement (or a statement that there are none) | a Yes |
| 1-b | Governance documents | Governance documents describing each membership, stock or capital commitment, issued and unissued, with voting and any special convertible rights, cited by page, section or paragraph | a Yes |
| 1-c | Structure chart | An illustration of the complete organizational structure, with ownership and control of every entity above the organization and each foreign interest of 5% or more (both structures where ownership and control are separated) | a Yes |
| 1-d | Cap table or ledger | A stock, membership or capitalization table, participation or unit ledger: legal name, citizenship, address, country of registration, percentage of interest, and voting versus equity percentage | a Yes |
| 1-e | Aggregated holdings | Where foreign persons from the same country or affiliated entities hold 5% or more in aggregate: each one, and the overall percentage, with voting versus equity | a Yes, when same-country holdings reach 5% together |
| 1-f | Trust parties | Name and citizenship of the trust beneficiaries, trustees, and whoever created the trust or placed assets in it | a Yes, when a trust is an owner |

### Question 2: Foreign interests you own

| Item | Short name | Asked for | When |
|---|---|---|---|
| 2-a | Foreign interests | Each foreign interest: name, citizenship, address, country of registration, owner and percentage owned; if your management owns it, their name, citizenship and title with you and at the foreign interest | a Yes |
| 2-b | Joint venture partners | For each foreign joint venture: every partner’s name, citizenship, address, country of registration and percentage owned, the purpose of the venture, and the controlling partner | a Yes, when a holding is a joint venture |

### Question 3: Foreign persons in management

| Item | Short name | Asked for | When |
|---|---|---|---|
| 3-a | Charter and governance documents | Charter and governance documents (by-laws, operating or partnership agreement, articles of incorporation) describing each affected position, or equivalent detail where they do not | a Yes |
| 3-b | Person details | Each foreign person: name, title or position, roles and responsibilities, citizenship, immigration status, and personnel security clearance or exclusion status | a Yes |
| 3-c | Ties | Previous professional, academic or familial ties between the foreign person and your managers or owners | a Yes |

### Question 4: Foreign control or influence

| Item | Short name | Asked for | When |
|---|---|---|---|
| 4-a | Governance excerpts | Copies or excerpts of governance documents describing each position and the authorities it holds (required whatever the answer) | *any answer* |
| 4-b | Person and authorities | Each foreign person: name, title or position, citizenship, binding or decision-making authorities, and all details of their control or influence | a Yes |
| 4-c | Decisions and consent | The decisions each can make, and whether alone or only with others’ consent, including whether those others are foreign persons | a Yes |

### Question 5: Foreign contracts and arrangements

| Item | Short name | Asked for | When |
|---|---|---|---|
| 5-a | Each arrangement | Each foreign person: name, citizenship, address, country of registration, percentage of gross income or compensation, nature of involvement and length of involvement | a Yes |
| 5-b | Technology and sensitivity | The technology, services or obligations involved, and whether they relate to defense, nuclear, controlled unclassified or classified items or information, or to export-controlled technology or information | a Yes |
| 5-c | U.S. Government supply | Whether the foreign person supplies software, code, parts, services or components used on U.S. Government contracts; if so the product or service, the offerings affected, whether U.S. Government customers use them, and who those customers are | a Yes |
| 5-d | Full identification | Even where many small, non-defense involvements (under 5% of gross income) are summarized by country: full identification of every foreign supplier used on U.S. Government contracts, and of every foreign provider of a service that substantially aids operations | a Yes |
| 5-e | Academic populations | Academic institutions: foreign graduate and research student and faculty populations by country and percentage, research agreements with foreign persons, and exchange programs | a Yes, for academic institutions |
| 5-f | Non-profit membership | Non-academic non-profits: foreign participation or membership by country, number and percentage; foreign persons with special rights or representation; levels of membership and their rights | a Yes, for non-academic non-profits |

### Question 6: Foreign indebtedness

| Item | Short name | Asked for | When |
|---|---|---|---|
| 6-a | Creditors and collateral | To whom indebted or liable and what collateral was furnished or pledged; if stock, equity or assets were pledged, the loan agreement or extracts (including default procedures); financial institutions distinguished from individuals | a Yes |
| 6-b | Convertible debt | For convertible debentures: the percentage of the organization the foreign person would own on conversion | a Yes, when debt is convertible |
| 6-c | Aggregate foreign debt | The aggregate foreign debt held by foreign persons or financial institutions | a Yes |
| 6-d | Defaults | For loans in default: details, including dates and descriptions of litigation, supplemental agreements and continuing obligations | a Yes, when a loan is in default |
| 6-e | Assets and liabilities | Total assets and total liabilities (U.S. dollars) for the last 3 fiscal years, or every year the organization has existed if fewer | a Yes |
| 6-f | Bankruptcy | Whether any entity in the organization filed bankruptcy in the past 5 years; if so, the type and full details | a Yes |
| 6-g | Control covenants | Whether the foreign debt has covenants allowing outside parties to assume operational control, and what would trigger them | a Yes |

### Question 7: Foreign revenue

| Item | Short name | Asked for | When |
|---|---|---|---|
| 7-a | Overall foreign share | The overall percentage of income from foreign sources, by name, citizenship, address, country of registration, nature of involvement and type of services or products (required whatever the answer) | *any answer* |
| 7-b | Single sources of 5%+ | Each single foreign source of 5% or more of total revenue or net income | a Yes |
| 7-c | Gifts and endowments | Academic institutions: foreign gifts and endowments, amounts overall and by country, recipient school and purpose | *any answer*, for academic institutions |

### Question 8: Managers serving foreign persons

| Item | Short name | Asked for | When |
|---|---|---|---|
| 8-a | Person details | Each person: name, title or position with you, citizenship, immigration status, and personnel security clearance or exclusion status | a Yes |
| 8-b | Foreign persons served | Each foreign person they serve, by name and address, and the capacity in which they serve | a Yes |
| 8-c | Position details | Length of involvement, positions held and their responsibilities, percentage of time devoted to each foreign interest, average visits per year, and the foreign interest’s relationship to your organization | a Yes |

### Question 9: Other foreign control or influence

| Item | Short name | Asked for | When |
|---|---|---|---|
| 9-a | Description | Each foreign involvement in detail: the persons and entities, countries, methods, dates, activities and outcome, with supporting documents | a Yes |
