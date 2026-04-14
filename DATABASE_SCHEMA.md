# Database Schema Documentation

Generated on: 2025-09-30T19:05:41.048Z
Supabase URL: https://gqcckluwaqyxxeysldgg.supabase.co

## Overview

This document provides a comprehensive overview of the CRM database schema including tables, relationships, constraints, and policies.

## Tables

### users

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | NO | N/A | - |
| name | text | NO | N/A | - |
| email | text | NO | N/A | - |
| role | text | NO | N/A | - |
| position | unknown | YES | N/A | - |
| created_at | timestamp with time zone | NO | N/A | - |
| updated_at | timestamp with time zone | NO | N/A | - |
| created_by_admin_id | unknown | YES | N/A | - |
| employee_creation_limit | unknown | YES | N/A | - |
| logo_url | unknown | YES | N/A | - |
| google_id | unknown | YES | N/A | - |
| permissions | jsonb | NO | N/A | - |
| gmail_connected | boolean | NO | N/A | - |
| service_type_access | array | NO | N/A | - |
| position_id | unknown | YES | N/A | - |

#### Primary Key
- id

#### Foreign Keys
- id → auth.users.id
- created_by_admin_id → users.id

#### Sample Data (3 records)
```json
[
  {
    "id": "d77ac5de-bb08-4254-94d3-b363dfb4161a",
    "name": "Test User",
    "email": "test@example.com",
    "role": "admin",
    "position": null,
    "created_at": "2025-06-06T09:43:56.972385+00:00",
    "updated_at": "2025-06-06T09:54:38.813069+00:00",
    "created_by_admin_id": null,
    "employee_creation_limit": null,
    "logo_url": null,
    "google_id": null,
    "permissions": {
      "leads": {
        "edit": "assigned",
        "view": "assigned",
        "assign": false,
        "create": true,
        "delete": "created",
        "import": false,
        "convert": true
      },
      "users": {
        "edit": "none",
        "view": "none",
        "create": false,
        "delete": false
      },
      "renewals": {
        "view": "assigned",
        "manage": "assigned"
      },
      "customers": {
        "edit": "assigned",
        "view": "assigned",
        "assign": false,
        "create": true,
        "delete": "created",
        "import": false
      },
      "followUps": {
        "edit": "created",
        "view": "assigned",
        "create": true,
        "delete": "created"
      },
      "serviceTypes": [
        "training"
      ],
      "communications": {
        "edit": "created",
        "view": "assigned",
        "create": true,
        "delete": "created"
      }
    },
    "gmail_connected": false,
    "service_type_access": [
      "training"
    ],
    "position_id": null
  },
  {
    "id": "9e482093-7920-443f-b26b-eb478975b1b4",
    "name": "Srihari",
    "email": "srihari@example.com",
    "role": "admin",
    "position": "Administrator",
    "created_at": "2025-06-24T14:20:22.385847+00:00",
    "updated_at": "2025-06-25T11:15:59.139877+00:00",
    "created_by_admin_id": null,
    "employee_creation_limit": 10,
    "logo_url": "https://gqcckluwaqyxxeysldgg.supabase.co/storage/v1/object/public/logos/admin-logos/9e482093-7920-443f-b26b-eb478975b1b4_1750774822414.png",
    "google_id": null,
    "permissions": {
      "leads": {
        "edit": "subordinates",
        "view": "subordinates",
        "assign": true,
        "create": true,
        "delete": "subordinates",
        "import": true,
        "convert": true
      },
      "users": {
        "edit": "subordinates",
        "view": "subordinates",
        "create": true,
        "delete": false
      },
      "renewals": {
        "view": "subordinates",
        "manage": "subordinates"
      },
      "customers": {
        "edit": "subordinates",
        "view": "subordinates",
        "assign": true,
        "create": true,
        "delete": "subordinates",
        "import": true
      },
      "followUps": {
        "edit": "subordinates",
        "view": "subordinates",
        "create": true,
        "delete": "subordinates"
      },
      "viewUsers": true,
      "communications": {
        "edit": "subordinates",
        "view": "subordinates",
        "create": true,
        "delete": "subordinates"
      },
      "createEmployee": true
    },
    "gmail_connected": false,
    "service_type_access": [
      "training",
      "wealth",
      "insurance",
      "PMS",
      "equity",
      "mutual_funds",
      "AIF",
      "others"
    ],
    "position_id": null
  },
  {
    "id": "9efc8b3c-073b-427d-8ad7-f7da1e8d0859",
    "name": "Srihari",
    "email": "sripathi3@e.com",
    "role": "admin",
    "position": "Administrator",
    "created_at": "2025-06-25T15:47:11.919201+00:00",
    "updated_at": "2025-06-25T15:49:13.854579+00:00",
    "created_by_admin_id": null,
    "employee_creation_limit": 10,
    "logo_url": "https://gqcckluwaqyxxeysldgg.supabase.co/storage/v1/object/public/logos/admin-logos/9efc8b3c-073b-427d-8ad7-f7da1e8d0859_1750866431948.png",
    "google_id": null,
    "permissions": {
      "leads": {
        "edit": "subordinates",
        "view": "subordinates",
        "assign": true,
        "create": true,
        "delete": "subordinates",
        "import": true,
        "convert": true
      },
      "users": {
        "edit": "none",
        "view": "subordinates",
        "create": true,
        "delete": false
      },
      "renewals": {
        "view": "subordinates",
        "manage": "subordinates"
      },
      "customers": {
        "edit": "subordinates",
        "view": "subordinates",
        "assign": true,
        "create": true,
        "delete": "subordinates",
        "import": true
      },
      "followUps": {
        "edit": "created",
        "view": "subordinates",
        "create": true,
        "delete": "created"
      },
      "viewUsers": true,
      "deleteUser": false,
      "createAdmin": false,
      "communications": {
        "edit": "created",
        "view": "subordinates",
        "create": true,
        "delete": "created"
      },
      "createEmployee": true,
      "editUserPermissions": false
    },
    "gmail_connected": false,
    "service_type_access": [
      "training"
    ],
    "position_id": null
  }
]
```

---

### leads

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | NO | N/A | - |
| name | text | NO | N/A | - |
| email | text | NO | N/A | - |
| mobile | text | NO | N/A | - |
| city | text | NO | N/A | - |
| status | text | NO | N/A | - |
| lead_status | text | NO | N/A | - |
| assigned_to | uuid | NO | N/A | - |
| created_by | uuid | NO | N/A | - |
| created_at | timestamp with time zone | NO | N/A | - |
| updated_at | timestamp with time zone | NO | N/A | - |
| aum | integer | NO | N/A | - |
| company | text | NO | N/A | - |
| lead_source | text | NO | N/A | - |
| referred_by | text | NO | N/A | - |
| last_webinar_date | unknown | YES | N/A | - |
| income | unknown | YES | N/A | - |
| profession | unknown | YES | N/A | - |
| hobbies | unknown | YES | N/A | - |

#### Primary Key
- id

#### Foreign Keys
- assigned_to → users.id
- created_by → users.id

#### Sample Data (3 records)
```json
[
  {
    "id": "924a6114-736f-474a-8450-d58ca6bf2877",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "mobile": "9876543210",
    "city": "Mumbai",
    "status": "new",
    "lead_status": "not_contacted",
    "assigned_to": "5fd05166-b4a4-495f-b99e-ca3f664ac6a9",
    "created_by": "3142edc8-29f5-4e31-80a8-ca3336734381",
    "created_at": "2025-06-28T16:38:26.081841+00:00",
    "updated_at": "2025-06-28T16:38:26.081841+00:00",
    "aum": 500000,
    "company": "ABC Corp",
    "lead_source": "walk_in",
    "referred_by": "Jane Smith",
    "last_webinar_date": null,
    "income": null,
    "profession": null,
    "hobbies": null
  },
  {
    "id": "94197a78-c6e9-4b52-99ae-c2cf03212466",
    "name": "Jane Smith",
    "email": "jane.smith@example.com",
    "mobile": "9876543211",
    "city": "Delhi",
    "status": "new",
    "lead_status": "not_contacted",
    "assigned_to": "5fd05166-b4a4-495f-b99e-ca3f664ac6a9",
    "created_by": "3142edc8-29f5-4e31-80a8-ca3336734381",
    "created_at": "2025-06-28T16:38:26.334048+00:00",
    "updated_at": "2025-06-28T16:38:26.334048+00:00",
    "aum": 750000,
    "company": "XYZ Ltd",
    "lead_source": "reference",
    "referred_by": "John Doe",
    "last_webinar_date": null,
    "income": null,
    "profession": null,
    "hobbies": null
  },
  {
    "id": "42f224de-0e8e-4de6-9ed4-0aebba93a0ce",
    "name": "SSP Test",
    "email": "ssp@gmail.com",
    "mobile": "2324232324",
    "city": "Bhilai",
    "status": "new",
    "lead_status": "not_contacted",
    "assigned_to": "dd054acf-b435-42f5-a666-526922773d0d",
    "created_by": "dd054acf-b435-42f5-a666-526922773d0d",
    "created_at": "2025-06-28T16:37:03.396626+00:00",
    "updated_at": "2025-07-01T07:16:02.503179+00:00",
    "aum": null,
    "company": "ABC Private Limited",
    "lead_source": "reference",
    "referred_by": "Vishwa",
    "last_webinar_date": null,
    "income": null,
    "profession": null,
    "hobbies": null
  }
]
```

---

### customers

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | NO | N/A | - |
| name | text | NO | N/A | - |
| email | text | NO | N/A | - |
| mobile | text | NO | N/A | - |
| city | text | NO | N/A | - |
| status | text | NO | N/A | - |
| assigned_to | uuid | NO | N/A | - |
| created_by | uuid | NO | N/A | - |
| created_at | timestamp with time zone | NO | N/A | - |
| updated_at | timestamp with time zone | NO | N/A | - |
| start_date | timestamp with time zone | NO | N/A | - |
| lead_id | unknown | YES | N/A | - |
| payment_type | unknown | YES | N/A | - |
| payment_status | unknown | YES | N/A | - |
| aum | integer | NO | N/A | - |
| next_renewal | unknown | YES | N/A | - |
| next_review | unknown | YES | N/A | - |
| review_remarks | unknown | YES | N/A | - |
| batch_no | unknown | YES | N/A | - |
| dob | unknown | YES | N/A | - |
| address | unknown | YES | N/A | - |
| company | text | NO | N/A | - |
| engagement_flags | jsonb | NO | N/A | - |
| income | unknown | YES | N/A | - |
| profession | unknown | YES | N/A | - |
| hobbies | unknown | YES | N/A | - |

#### Primary Key
- id

#### Foreign Keys
- assigned_to → users.id
- created_by → users.id
- lead_id → leads.id

#### Sample Data (3 records)
```json
[
  {
    "id": "be93a8f8-2b1a-4cc5-b3da-ed304cd4e845",
    "name": "sri",
    "email": "aswerty@qw.com",
    "mobile": "4347985789",
    "city": "AFJSOIF",
    "status": "email_sent",
    "assigned_to": "9e482093-7920-443f-b26b-eb478975b1b4",
    "created_by": "2e789209-aad6-47ae-a326-3a69e39926c0",
    "created_at": "2025-06-26T16:09:34.363058+00:00",
    "updated_at": "2025-06-26T16:09:34.363058+00:00",
    "start_date": "2025-06-26T16:09:34.363058+00:00",
    "lead_id": null,
    "payment_type": null,
    "payment_status": null,
    "aum": 1323,
    "next_renewal": null,
    "next_review": null,
    "review_remarks": null,
    "batch_no": null,
    "dob": null,
    "address": null,
    "company": "GRJVPE",
    "engagement_flags": {
      "calls": false,
      "community": false,
      "welcomeEmail": false
    },
    "income": null,
    "profession": null,
    "hobbies": null
  },
  {
    "id": "3c0be5fa-bd0c-49c5-aa3c-7a3cd7b35e26",
    "name": "avsef",
    "email": "kowebe1w425@numerobo.com",
    "mobile": "4347185789",
    "city": "qwerty",
    "status": "active",
    "assigned_to": "9efc8b3c-073b-427d-8ad7-f7da1e8d0859",
    "created_by": "2e789209-aad6-47ae-a326-3a69e39926c0",
    "created_at": "2025-06-26T16:11:10.041208+00:00",
    "updated_at": "2025-06-26T16:11:10.041208+00:00",
    "start_date": "2025-06-26T16:10:05.375+00:00",
    "lead_id": null,
    "payment_type": "full_payment",
    "payment_status": null,
    "aum": 1312,
    "next_renewal": "2025-06-29T18:30:00+00:00",
    "next_review": null,
    "review_remarks": "",
    "batch_no": "",
    "dob": "2025-06-09T18:30:00+00:00",
    "address": "EFWM;'GFMWE",
    "company": "qwes",
    "engagement_flags": {
      "calls": false,
      "community": false,
      "welcomeEmail": false
    },
    "income": null,
    "profession": null,
    "hobbies": null
  },
  {
    "id": "178dc6b3-e9f8-4d73-b04e-88ba17537815",
    "name": "Mahera",
    "email": "mahera@gmail.com",
    "mobile": "1234567899",
    "city": "Karnool",
    "status": "email_sent",
    "assigned_to": "dd054acf-b435-42f5-a666-526922773d0d",
    "created_by": "dd054acf-b435-42f5-a666-526922773d0d",
    "created_at": "2025-06-29T04:59:22.3345+00:00",
    "updated_at": "2025-06-29T04:59:22.3345+00:00",
    "start_date": "2025-06-29T04:59:22.3345+00:00",
    "lead_id": null,
    "payment_type": null,
    "payment_status": null,
    "aum": null,
    "next_renewal": null,
    "next_review": null,
    "review_remarks": null,
    "batch_no": null,
    "dob": null,
    "address": null,
    "company": "Saptium",
    "engagement_flags": {
      "calls": false,
      "community": false,
      "welcomeEmail": false
    },
    "income": null,
    "profession": null,
    "hobbies": null
  }
]
```

---

### follow_ups

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | NO | N/A | - |
| date | timestamp with time zone | NO | N/A | - |
| notes | text | NO | N/A | - |
| next_call_date | timestamp with time zone | NO | N/A | - |
| lead_id | uuid | NO | N/A | - |
| customer_id | unknown | YES | N/A | - |
| created_by | uuid | NO | N/A | - |
| created_at | timestamp with time zone | NO | N/A | - |
| updated_at | timestamp with time zone | NO | N/A | - |
| is_completed | boolean | NO | N/A | - |

#### Primary Key
- id

#### Foreign Keys
- lead_id → leads.id
- customer_id → customers.id
- created_by → users.id

#### Sample Data (3 records)
```json
[
  {
    "id": "fd0dc3a7-1aba-417e-b056-3fda8dd4114a",
    "date": "2025-08-22T10:33:19.875+00:00",
    "notes": "zdvbxdfsgb",
    "next_call_date": "2025-08-29T18:30:00+00:00",
    "lead_id": "90a30e83-a73c-4447-9904-1046a8e1d912",
    "customer_id": null,
    "created_by": "9cdd8ceb-c66a-443d-a178-1100df22d2c4",
    "created_at": "2025-08-22T10:33:19.972034+00:00",
    "updated_at": "2025-08-22T10:33:19.972034+00:00",
    "is_completed": false
  },
  {
    "id": "c8b136bd-9183-414a-a968-d4caf299ba1d",
    "date": "2025-09-30T16:43:39.496+00:00",
    "notes": "afewqfwe",
    "next_call_date": "2025-09-30T16:43:34.59+00:00",
    "lead_id": "90a30e83-a73c-4447-9904-1046a8e1d912",
    "customer_id": null,
    "created_by": "3142edc8-29f5-4e31-80a8-ca3336734381",
    "created_at": "2025-09-30T16:43:39.713472+00:00",
    "updated_at": "2025-09-30T16:43:39.713472+00:00",
    "is_completed": false
  },
  {
    "id": "e99e9474-91a6-4074-814c-8c77626d41d9",
    "date": "2025-09-30T18:16:31.245+00:00",
    "notes": "vsvsvsvs",
    "next_call_date": "2025-09-30T18:16:25.75+00:00",
    "lead_id": "90a30e83-a73c-4447-9904-1046a8e1d912",
    "customer_id": null,
    "created_by": "0d71fe24-fcfa-4d0e-8b88-394f3d89766f",
    "created_at": "2025-09-30T18:16:31.434031+00:00",
    "updated_at": "2025-09-30T18:16:31.434031+00:00",
    "is_completed": false
  }
]
```

---

### communication_records

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | NO | N/A | - |
| lead_id | unknown | YES | N/A | - |
| customer_id | uuid | NO | N/A | - |
| type | text | NO | N/A | - |
| date | timestamp with time zone | NO | N/A | - |
| notes | text | NO | N/A | - |
| duration | unknown | YES | N/A | - |
| recording_url | unknown | YES | N/A | - |
| created_by | uuid | NO | N/A | - |
| created_at | timestamp with time zone | NO | N/A | - |
| updated_at | timestamp with time zone | NO | N/A | - |
| made_by | unknown | YES | N/A | - |
| recording_data | unknown | YES | N/A | - |
| email_subject | unknown | YES | N/A | - |
| email_body | unknown | YES | N/A | - |
| remark_text | text | NO | N/A | - |
| email_sent | boolean | NO | N/A | - |
| email_message_id | unknown | YES | N/A | - |
| email_in_reply_to | unknown | YES | N/A | - |
| email_references | unknown | YES | N/A | - |
| is_reply | boolean | NO | N/A | - |

#### Primary Key
- id

#### Foreign Keys
- lead_id → leads.id
- customer_id → customers.id
- created_by → users.id
- made_by → users.id

#### Sample Data (3 records)
```json
[
  {
    "id": "3f0ba418-ef14-4776-9765-1da38a65a75f",
    "lead_id": null,
    "customer_id": "431d32ff-a455-405a-8a0a-cf335cf07045",
    "type": "remark",
    "date": "2025-06-08T13:20:15.862+00:00",
    "notes": "qwerty12345",
    "duration": null,
    "recording_url": null,
    "created_by": "3142edc8-29f5-4e31-80a8-ca3336734381",
    "created_at": "2025-06-08T13:20:15.950446+00:00",
    "updated_at": "2025-06-08T13:20:15.950446+00:00",
    "made_by": null,
    "recording_data": null,
    "email_subject": null,
    "email_body": null,
    "remark_text": "qwerty12345",
    "email_sent": false,
    "email_message_id": null,
    "email_in_reply_to": null,
    "email_references": null,
    "is_reply": false
  },
  {
    "id": "cb581a50-878a-4281-be68-fc12c46fa199",
    "lead_id": null,
    "customer_id": "87ab3ad2-9bfb-465f-a715-b80e7f508056",
    "type": "remark",
    "date": "2025-06-17T10:58:13.323+00:00",
    "notes": "qwerty",
    "duration": null,
    "recording_url": null,
    "created_by": null,
    "created_at": "2025-06-17T10:58:13.470512+00:00",
    "updated_at": "2025-06-24T14:18:54.734917+00:00",
    "made_by": null,
    "recording_data": null,
    "email_subject": null,
    "email_body": null,
    "remark_text": "qwerty",
    "email_sent": false,
    "email_message_id": null,
    "email_in_reply_to": null,
    "email_references": null,
    "is_reply": false
  },
  {
    "id": "825c9f7a-ace3-47e9-9daf-d76a7f1b68fb",
    "lead_id": "c301dcc4-bd72-4fc2-bf35-00239865849e",
    "customer_id": null,
    "type": "remark",
    "date": "2025-07-01T07:18:54.639+00:00",
    "notes": "Urgent",
    "duration": null,
    "recording_url": null,
    "created_by": "dd054acf-b435-42f5-a666-526922773d0d",
    "created_at": "2025-07-01T07:18:55.134182+00:00",
    "updated_at": "2025-07-01T07:18:55.134182+00:00",
    "made_by": null,
    "recording_data": null,
    "email_subject": null,
    "email_body": null,
    "remark_text": "Urgent",
    "email_sent": false,
    "email_message_id": null,
    "email_in_reply_to": null,
    "email_references": null,
    "is_reply": false
  }
]
```

---

### renewal_history

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | uuid | NO | N/A | - |
| customer_id | uuid | NO | N/A | - |
| date | timestamp with time zone | NO | N/A | - |
| amount | integer | NO | N/A | - |
| status | text | NO | N/A | - |
| notes | text | NO | N/A | - |
| next_renewal_date | timestamp with time zone | NO | N/A | - |
| created_at | timestamp with time zone | NO | N/A | - |
| updated_at | timestamp with time zone | NO | N/A | - |

#### Primary Key
- id

#### Foreign Keys
- customer_id → customers.id

#### Sample Data (1 records)
```json
[
  {
    "id": "52c1bca6-f587-4a18-8f4b-84a9b963708b",
    "customer_id": "87ab3ad2-9bfb-465f-a715-b80e7f508056",
    "date": "2025-06-17T11:03:18.293+00:00",
    "amount": 122220,
    "status": "pending",
    "notes": "",
    "next_renewal_date": "2025-06-25T18:30:00+00:00",
    "created_at": "2025-06-17T11:03:18.434184+00:00",
    "updated_at": "2025-06-17T11:03:18.434184+00:00"
  }
]
```

---

### google_tokens

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|


#### Primary Key
- id

#### Foreign Keys
- user_id → users.id

#### Sample Data (0 records)
```json
[]
```

---

### service_types

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| id | text | NO | N/A | - |
| display_name | text | NO | N/A | - |
| description | text | NO | N/A | - |
| is_active | boolean | NO | N/A | - |
| is_paid | boolean | NO | N/A | - |

#### Primary Key
- id

#### Foreign Keys
No foreign keys

#### Sample Data (3 records)
```json
[
  {
    "id": "training",
    "display_name": "Training",
    "description": "Training services for wealth management",
    "is_active": true,
    "is_paid": true
  },
  {
    "id": "wealth",
    "display_name": "Wealth Management",
    "description": "Wealth management consulting services",
    "is_active": true,
    "is_paid": false
  },
  {
    "id": "equity",
    "display_name": "Equity",
    "description": "Equity investment services",
    "is_active": true,
    "is_paid": false
  }
]
```

---

### lead_service_types

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| lead_id | uuid | NO | N/A | - |
| service_type | text | NO | N/A | - |

#### Primary Key
No primary key defined

#### Foreign Keys
- lead_id → leads.id

#### Sample Data (3 records)
```json
[
  {
    "lead_id": "924a6114-736f-474a-8450-d58ca6bf2877",
    "service_type": "training"
  },
  {
    "lead_id": "94197a78-c6e9-4b52-99ae-c2cf03212466",
    "service_type": "training"
  },
  {
    "lead_id": "42f224de-0e8e-4de6-9ed4-0aebba93a0ce",
    "service_type": "training"
  }
]
```

---

### customer_service_types

**Type:** BASE TABLE

#### Columns
| Column | Type | Nullable | Default | Description |
|--------|------|----------|---------|-------------|
| customer_id | uuid | NO | N/A | - |
| service_type | text | NO | N/A | - |

#### Primary Key
No primary key defined

#### Foreign Keys
- customer_id → customers.id

#### Sample Data (3 records)
```json
[
  {
    "customer_id": "431d32ff-a455-405a-8a0a-cf335cf07045",
    "service_type": "training"
  },
  {
    "customer_id": "431d32ff-a455-405a-8a0a-cf335cf07045",
    "service_type": "insurance"
  },
  {
    "customer_id": "87ab3ad2-9bfb-465f-a715-b80e7f508056",
    "service_type": "training"
  }
]
```

---


## Enums

### user_role
Type: Enum

### service_type
Type: Enum


## Database Functions

### handle_new_user
- **Returns:** trigger
- **Parameters:** None
- **Description:** Creates user profile when new auth user is created

### get_dashboard_stats
- **Returns:** json
- **Parameters:** user_id UUID
- **Description:** Returns dashboard statistics based on user role

### get_service_type_distribution
- **Returns:** json
- **Parameters:** user_id UUID
- **Description:** Returns service type distribution for analytics

### convert_lead_to_customer
- **Returns:** UUID
- **Parameters:** lead_id UUID, customer_data JSONB, service_types service_type[]
- **Description:** Converts a lead to customer with service types

### get_user_role
- **Returns:** user_role
- **Parameters:** user_id UUID
- **Description:** Helper function to get user role

### is_admin_of_user
- **Returns:** boolean
- **Parameters:** admin_id UUID, user_id UUID
- **Description:** Checks if user is admin of another user

### get_subordinate_ids
- **Returns:** UUID[]
- **Parameters:** admin_id UUID
- **Description:** Returns array of subordinate user IDs


## Row Level Security Policies

### users
- **Policy:** Users can view their own profile
- **Type:** SELECT

### users
- **Policy:** Developers can view all users
- **Type:** SELECT

### users
- **Policy:** Admins can view their subordinates
- **Type:** SELECT

### users
- **Policy:** Users can update their own profile
- **Type:** UPDATE

### users
- **Policy:** Developers can update any user
- **Type:** UPDATE

### users
- **Policy:** Admins can update their subordinates
- **Type:** UPDATE

### users
- **Policy:** Developers can create users
- **Type:** INSERT

### users
- **Policy:** Admins can create employees
- **Type:** INSERT

### leads
- **Policy:** Developers can access all leads
- **Type:** ALL

### leads
- **Policy:** Users can view assigned/created leads
- **Type:** SELECT

### leads
- **Policy:** Users can create leads
- **Type:** INSERT

### leads
- **Policy:** Users can update assigned/created leads
- **Type:** UPDATE

### leads
- **Policy:** Users can delete their created leads
- **Type:** DELETE

### customers
- **Policy:** Developers can access all customers
- **Type:** ALL

### customers
- **Policy:** Users can view assigned/created customers
- **Type:** SELECT

### customers
- **Policy:** Users can create customers
- **Type:** INSERT

### customers
- **Policy:** Users can update assigned/created customers
- **Type:** UPDATE

### customers
- **Policy:** Users can delete their created customers
- **Type:** DELETE


## Relationships Diagram

```mermaid
erDiagram
    users ||--o{ leads : "assigned_to/created_by"
    users ||--o{ customers : "assigned_to/created_by"
    users ||--o{ follow_ups : "created_by"
    users ||--o{ communication_records : "created_by/made_by"
    users ||--|| google_tokens : "user_id"

    leads ||--o{ customers : "lead_id"
    leads ||--o{ follow_ups : "lead_id"
    leads ||--o{ communication_records : "lead_id"
    leads ||--o{ lead_service_types : "lead_id"

    customers ||--o{ follow_ups : "customer_id"
    customers ||--o{ communication_records : "customer_id"
    customers ||--o{ renewal_history : "customer_id"
    customers ||--o{ customer_service_types : "customer_id"

    service_types ||--o{ lead_service_types : "service_type"
    service_types ||--o{ customer_service_types : "service_type"
```

---
*Generated by Supabase Database Schema Extractor v1.0.0*
