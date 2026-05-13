# Vehicle Service Management System

A full-stack web application for managing vehicle repairs, component inventory, service orders, and revenue analytics.

---

## Features

| Feature | Details |
|---|---|
| **Component Registry** | Register new/repair parts with name, type, and price |
| **Vehicle Tracking** | Store vehicle identity and owner information |
| **Service Orders** | Create orders, link issues, add components per issue |
| **Price Calculation** | Auto-computes parts + labour = total cost |
| **Payment Simulation** | One-click payment with receipt confirmation |
| **Revenue Charts** | Interactive daily / monthly / yearly charts (Recharts) |
| **Unit Tests** | Model, API, and workflow tests (Django test runner) |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Django 4.2 + Django REST Framework |
| Frontend | React 18 + Vite 5 |
| Styling | Tailwind CSS 3 |
| Charts | Recharts 2 |
| Database | SQLite (default) |
| HTTP Client | Axios |

---

## Project Structure

```
Django_Project_1/
├── backend/                        # Django project
│   ├── manage.py
│   ├── requirements.txt
│   ├── vehicle_service/            # Project settings
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── asgi.py
│   └── service/                    # Core Django app
│       ├── models.py               # Component, Vehicle, ServiceOrder, ServiceOrderItem
│       ├── serializers.py
│       ├── views.py                # ViewSets + DashboardView + RevenueView
│       ├── urls.py
│       ├── admin.py
│       └── tests.py               # 15+ unit/API tests
│
├── frontend/                       # React + Vite project
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── App.jsx                 # Router setup
│       ├── api/client.js           # Axios instance with interceptors
│       ├── components/
│       │   ├── Layout.jsx          # Sidebar layout
│       │   ├── StatusBadge.jsx     # Colour-coded badges
│       │   └── LoadingSpinner.jsx
│       └── pages/
│           ├── Dashboard.jsx       # Stats + recent orders
│           ├── components/         # Component CRUD
│           ├── vehicles/           # Vehicle CRUD
│           ├── service-orders/     # Order list, create, detail + payment
│           └── revenue/            # Interactive revenue charts
│
└── README.md
```

---

## Setup & Installation

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm or pnpm

---

### Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create and activate a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create database migrations for the service app
python manage.py makemigrations service

# Apply migrations
python manage.py migrate

# (Optional) Create a superuser for the Django admin
python manage.py createsuperuser

# Start the Django development server
python manage.py runserver
```

The backend API will be available at: `http://localhost:8000/api/`

Django Admin: `http://localhost:8000/admin/`

---

### Frontend Setup

```bash
# Navigate to the frontend directory (from project root)
cd frontend

# Install dependencies
npm install

# Start the Vite development server
npm run dev
```

The React app will be available at: `http://localhost:5173`

> The Vite dev server proxies all `/api` requests to `http://localhost:8000` — no CORS configuration needed during development.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET/POST | `/api/components/` | List / create components |
| GET/PUT/PATCH/DELETE | `/api/components/{id}/` | Component detail |
| GET/POST | `/api/vehicles/` | List / create vehicles |
| GET/PUT/PATCH/DELETE | `/api/vehicles/{id}/` | Vehicle detail |
| GET/POST | `/api/service-orders/` | List / create service orders |
| GET/PUT/PATCH/DELETE | `/api/service-orders/{id}/` | Order detail |
| POST | `/api/service-orders/{id}/add-item/` | Add a component to an order |
| POST | `/api/service-orders/{id}/remove-item/` | Remove a component from an order |
| POST | `/api/service-orders/{id}/update-status/` | Change order status |
| POST | `/api/service-orders/{id}/pay/` | Simulate payment |
| GET | `/api/dashboard/` | Dashboard statistics |
| GET | `/api/revenue/daily/` | Daily revenue data |
| GET | `/api/revenue/monthly/` | Monthly revenue data |
| GET | `/api/revenue/yearly/` | Yearly revenue data |

---

## Running Tests

```bash
cd backend
python manage.py test service
```

Tests cover:
- **Model tests** — Component, Vehicle, ServiceOrder, ServiceOrderItem
- **API tests** — CRUD operations, add/remove items, payment flow, status transitions

---

## Build for Production

```bash
# Build the React app
cd frontend
npm run build
# Output is in frontend/dist/

# Collect Django static files
cd ../backend
python manage.py collectstatic
```

---

## Key Design Decisions

- **Price snapshot**: `ServiceOrderItem.price_at_time` stores the component price at the time of adding — future price changes do not affect existing orders.
- **Payment simulation**: Marks the order as `paid`, records `paid_at` timestamp, and returns total amount collected — no real payment gateway.
- **Revenue calculation**: Aggregated from all `paid` orders in Python, supporting daily / monthly / yearly grouping.
