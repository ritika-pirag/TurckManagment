# Truck Management System - Improvement Plan 🚚

Ye document client (**Noor1926**) ki requirements aur system mein hone wale badlavon ka poora breakdown hai.

## 📌 Client Requirements (Chat Summary)
1. **Manual Pay Edit:** Admin driver ke pay hours manually change kar sake (extra 1-2 hours adjustment).
2. **Two Pay Modes:** System mein **Driver Pay** aur **Sub-contractor Pay** alag-alag manage honi chahiye.
3. **5% GST Calculation:** Sub-contractors ko pay karte waqt 5% GST auto-calculate hona chahiye.
4. **Real-time Calculation:** Driver aur Admin dono ko screen par instantly calculation dikhni chahiye.

---

## 🛠️ Role-wise Mapping & Code Locations

### 1. Admin Side (Full Control)
| Requirement | UI Page | Backend Controller | Logic |
| :--- | :--- | :--- | :--- |
| **Edit Driver Pay** | `AdminTicketInbox.jsx` | `adminController.js` | `Invoice Qty` vs `Pay Qty` ka bifurcation. |
| **Select Pay Mode** | `AdminDrivers.jsx` | `adminController.js` | Dropdown: [Company Driver / Sub-contractor]. |
| **GST Reports** | `AdminSettlements.jsx`| `pdfGenerator.js` | If mode == Sub-contractor, then Add 5% GST. |

### 2. Driver Side (Transparency)
| Requirement | UI Page | Backend Controller | Logic |
| :--- | :--- | :--- | :--- |
| **Real-time Dashboard**| `DriverDashboard.jsx` | `driverController.js` | Approved extra hours total pay mein judne chahiye. |
| **Pay Breakdown** | `DriverMyPay.jsx` | `driverController.js` | Base Pay + Extra Hours + GST ka breakdown dikhana. |

---

## 🏗️ Technical Implementation Steps

### Step 1: Database Upgrade (SQL)
Humein `drivers` aur `tickets` tables mein niche diye gaye columns add karne honge:
```sql
-- Drivers table update
ALTER TABLE drivers ADD COLUMN pay_mode ENUM('Driver', 'Sub-contractor') DEFAULT 'Driver';

-- Tickets table update
ALTER TABLE tickets ADD COLUMN pay_quantity DECIMAL(10,2);
ALTER TABLE tickets ADD COLUMN extra_hours DECIMAL(10,2) DEFAULT 0.00;
ALTER TABLE tickets ADD COLUMN gst_amount DECIMAL(10,2) DEFAULT 0.00;
```

### Step 2: Backend Calculation Update
`adminController.js` mein calculation logic ko badalkar:
`TotalPay = (PayQuantity + ExtraHours) * PayRate`
`If Sub-contractor: GrandTotal = TotalPay + (TotalPay * 0.05)`

### Step 3: Frontend UI Enhancements
- `AdminTicketInbox.jsx` mein **"Adjust Pay"** ka button aur input field add karna.
- `AdminDrivers.jsx` (Add Driver Modal) mein **Pay Mode** dropdown dena.
- `DriverMyPay.jsx` mein columns update karna.

---

## 📁 Suggested Folder Structure for Changes
- **Backend:** `truck-managment-backend/controllers/adminController.js`
- **Frontend:** `truck-managment-frontend/src/Dashboard/Admin/AdminTicketInbox.jsx`
- **Frontend:** `truck-managment-frontend/src/Dashboard/Driver/DriverMyPay.jsx`
- **Utils:** `truck-managment-backend/utils/pdfGenerator.js`

---
**Status:** 🕒 Implementation Pending.
Testing karne ke liye aap ye steps follow karein, isse aapko saare naye badlav (changes) dikh jayenge:

1. Sidebar Check Karein
Sabse pehle side menu dekhein:

Kya "Manage Drivers & Pay Modes" aur "Ticket Management" naam dikh rahe hain?
2. Driver ka Pay Mode Set Karein
"Manage Drivers & Pay Modes" mein jayein.
Kisi bhi driver ko Edit karein.
Niche dropdown mein "Sub-contractor (Individual)" select karein aur Save karein.
3. Ticket Pay Adjust Karein (Sabse Important)
Ab "Ticket Management" (pehle Ticket Inbox tha) mein jayein.
Usi driver ka koi ticket dhundein jise aapne "Sub-contractor" banaya hai.
Edit (pencil icon) par click karein.
Modal mein niche "Pay Adjustments" section dekhein:
Extra Hours mein 2 likh kar dekhein.
Aap dekhenge ki Grand Total Pay aur 5% GST automatically change ho jayenge.
Ise Save kar dein.
4. Driver Side par Check Karein
Ab us driver ki ID se login karein (ya Admin dashboard se driver ke account ka view dekhein agar available hai).
"My Earnings" menu mein jayein.
Wahan aapko us ticket ka pura breakdown dikhega:
Invoice Hours (jo original the)
Extra Hours (jo aapne admin se add kiye)
Total Net Pay (jisne GST bhi juda hoga)
Summary Table for Testing:
Feature	Kahan Check Karein	Kya Dekhna Hai
Pay Mode	Manage Drivers	Sub-contractor selection dropdown
Extra Hours	Ticket Edit Modal	Manual input and auto-calculation
GST Calculation	Ticket Edit Modal	5% GST automatically dikhega (Sub-contractors ke liye)
Driver View	My Earnings	Detailed breakdown (Invoice vs Pay hours)
Aap ek baar Sub-contractor driver ke ticket par Extra Hours add karke dekhiye, aapko logic turant samajh aa jayega!

Request URL