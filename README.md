![Inventory page on desktop and mobile](./docs/banner.png)

[![CI](https://github.com/20davo/asset-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/20davo/asset-management-system/actions/workflows/ci.yml)
![.NET 10](https://img.shields.io/badge/.NET_10-512BD4?logo=dotnet&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL_16-4169E1?logo=postgresql&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white)

# Asset Management System

A full-stack web application for managing company equipment, designed as an internal tool for small businesses.

This portfolio project is built with an ASP.NET Core REST API, a React frontend, and PostgreSQL. The API enforces the business rules and handles concurrent updates.

Try the **[live demo](https://www.assetmanagement-demo.hu)**.

> [!NOTE]
> You can use the demo accounts or register your own. The first load can take a short while because the demo runs on free hosting.

## Business rules

**Asset states**

```mermaid
stateDiagram-v2
    direction LR
    state "Checked out" as CheckedOut
    state "In maintenance" as Maintenance
    Available --> CheckedOut: check out
    CheckedOut --> Available: return
    Available --> Maintenance: move to maintenance
    Maintenance --> Available: mark as available
```

**Permissions**

| | User | Admin |
| --- | --- | --- |
| Inventory | Read | Read, create, update, delete |
| Checkout | For themselves, up to 30 days | For any user, with any due date |
| Return | Own assignments | All assignments |
| Assignment history | Own | All |
| Maintenance status | Read | Change |
| Users and roles | | Manage |

**Restrictions**

- A checked-out asset cannot be deleted or moved to maintenance.
- A user with active assignments cannot become an admin.
- The last admin cannot be deleted or lose the admin role.

## Architecture

```mermaid
flowchart LR
    B["Browser<br>React app"] -->|"JSON + JWT"| C
    subgraph API["ASP.NET Core API"]
        C["Controllers"] --> S["Services"] --> E["EF Core"]
    end
    E --> D[("PostgreSQL")]
    S --> F[/"Image files"/]
```

**Backend**

- Layered structure with thin controllers and a service layer behind interfaces. The business rules are in the services.
- Write operations return a shared `ServiceResult`. One extension method maps it to an HTTP response.
- DTOs separate the API contract from the EF Core entities.
- JWT authentication with role-based authorization, BCrypt password hashing, and IP-based rate limiting for sign-in and registration.

**Database**

- Three entities (`User`, `Equipment`, `Checkout`). Each assignment is a separate `Checkout` record, and it is active until it has a return date.
- Unique indexes on email and serial number, and a partial unique index on active checkouts.
- Schema changes are EF Core migrations, applied on startup.

**Frontend**

- React Router with role-based routes, and React Context for session, language, and theme.
- One Axios client with interceptors for the token and for 401 and 403 responses.
- Search, filters, and sorting are stored in the URL.
- API error codes are mapped to English and Hungarian messages.

**API endpoints**

The endpoints can be viewed in the [Swagger UI of the demo API](https://ams-demo-api-f6g3hvfudcgaajd2.germanywestcentral-01.azurewebsites.net/swagger).

<details>
<summary>Endpoints and access</summary>

| Endpoint | Access |
| --- | --- |
| `POST /api/auth/register` | Public, if registration is enabled |
| `POST /api/auth/login` | Public |
| `POST /api/auth/change-password` | Signed-in users |
| `GET /api/equipment` | Signed-in users |
| `GET /api/equipment/{id}` | Signed-in users |
| `POST /api/equipment` | Admin |
| `PUT /api/equipment/{id}` | Admin |
| `DELETE /api/equipment/{id}` | Admin |
| `POST /api/equipment/{id}/checkout` | Signed-in users |
| `POST /api/equipment/{id}/return` | Assigned user or admin |
| `POST /api/equipment/{id}/mark-maintenance` | Admin |
| `POST /api/equipment/{id}/mark-available` | Admin |
| `GET /uploads/equipment/{fileName}` | Signed-in users |
| `GET /api/checkout` | Admin |
| `GET /api/checkout/{id}` | Admin |
| `GET /api/checkout/user/{userId}` | Admin |
| `GET /api/checkout/my` | Signed-in users |
| `GET /api/users` | Admin |
| `GET /api/users/{id}` | Admin |
| `PUT /api/users/{id}` | Admin |
| `DELETE /api/users/{id}` | Admin |

</details>

## Edge cases

| Case | Behavior | Implementation |
| --- | --- | --- |
| Two checkouts of the same asset at the same time | One succeeds, the other is rejected | Partial unique index |
| Asset deleted during a checkout | The later write gets `409 Conflict` | Optimistic concurrency with a row version |
| Password changed | Earlier tokens are rejected | Token version, checked on every request |
| Other file type with an image extension | The upload is rejected | File signature check |
| Leaving a form with unsaved changes | Confirmation dialog | React Router blocker |

The first three are covered by integration tests.

## Tests

More than 100 automated tests run in GitHub Actions on every push to main and on pull requests, together with linting and type checks.

- **Backend:** xUnit unit tests, and integration tests against PostgreSQL with Testcontainers
- **Frontend:** Vitest and Testing Library

## Environments

| | Development | Demo | Production-like |
| --- | --- | --- | --- |
| Data | Empty, with one admin account | Sample data, reset regularly | Empty, no accounts |
| Frontend | Vite dev server | Static build | Static build behind Nginx |
| Registration | Enabled | Enabled | Disabled |
| Rate limiting | Disabled | Enabled | Enabled |
| Swagger | Enabled | Enabled | Disabled |

Each environment has a Docker Compose setup and can run locally.

**Demo deployment**

```mermaid
flowchart LR
    G["GitHub Actions<br>CD workflow"] -->|"Docker image"| R["GitHub Container<br>Registry"]
    R --> A
    G -->|"static build"| S
    subgraph Azure
        A["App Service<br>API container"]
        S["Static Web Apps<br>React app"]
        F[/"App Service storage<br>images"/]
    end
    A --> F
    A --> N[("Neon<br>PostgreSQL")]
```

The CD workflow is started manually and ends with a smoke test. The API deployment signs in to Azure with OpenID Connect.

## Known limitations

- The JWT is stored in `localStorage`, which is exposed to XSS. `HttpOnly` cookies would be safer.
- Deleting a user or an asset also deletes its assignment history. Soft delete would keep it.
- There is no password reset and no due date notification.
- The list endpoints have no paging.
- There is no monitoring or central logging.

## License

All rights reserved. The source code is public for portfolio purposes only.
