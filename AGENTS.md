PROJECT BLUEPRINT: CleanSet AI

CleanSet AI adalah AI-powered data cleaning workspace untuk membantu pengguna membersihkan dataset CSV, terutama masalah missing value. Aplikasi ini memungkinkan user upload CSV, melihat kualitas dataset, mendapatkan rekomendasi metode cleaning dari AI, memilih metode secara manual, menjalankan cleaning, membandingkan hasil before-after, lalu mengunduh cleaned dataset dan cleaning report.

==================================================
1. CORE IDEA
==================================================

Nama aplikasi:
CleanSet AI

Tagline:
Clean messy datasets with AI precision.

Deskripsi singkat:
CleanSet AI membantu mahasiswa, data analyst pemula, data engineer pemula, dan pengguna umum untuk memahami masalah kualitas data pada file CSV. Aplikasi ini menganalisis missing value, duplicate rows, tipe data, kemungkinan outlier, kemungkinan ID column, dan kemungkinan target column. Setelah itu, AI memberikan rekomendasi metode cleaning yang cocok untuk setiap kolom, lengkap dengan alasan, confidence score, dan risk warning.

Tujuan utama:
Mengubah dataset kotor menjadi dataset yang lebih siap digunakan dengan proses yang transparan, mudah dipahami, dan tetap bisa dikontrol oleh user.

==================================================
2. TARGET USER
==================================================

Target utama:
- Mahasiswa
- Data analyst pemula
- Data engineer pemula
- Peserta bootcamp data
- Orang yang sedang belajar machine learning
- Orang yang punya dataset CSV tapi bingung membersihkannya

Masalah user:
- Tidak tahu kolom mana yang punya missing value
- Bingung memilih metode imputasi yang tepat
- Tidak tahu kapan harus pakai mean, median, mode, drop rows, atau metode lain
- Takut salah membersihkan data dan membuat hasil analisis bias
- Butuh report yang menjelaskan proses cleaning
- Ingin membersihkan dataset tanpa menulis kode Python manual

==================================================
3. MAIN USER FLOW
==================================================

Alur utama aplikasi:

1. User membuka Landing Page
2. User klik Start Cleaning
3. User masuk ke Workspace
4. User upload file CSV
5. Sistem validasi file
6. Sistem melakukan dataset profiling
7. Sistem menampilkan dataset health report
8. AI menganalisis summary dataset
9. AI memberi rekomendasi metode cleaning per kolom
10. User bisa menerima rekomendasi AI atau mengganti metode secara manual
11. User klik Apply Cleaning
12. Backend membersihkan dataset
13. Sistem menampilkan before-after comparison
14. User download cleaned CSV
15. User download cleaning report
16. Opsional: user login untuk menyimpan history/report

==================================================
4. PAGE STRUCTURE
==================================================

Routes utama:

/ 
Landing Page

/workspace
Upload Dataset

/workspace/profile
Dataset Profiling

/workspace/recommendations
AI Recommendations

/workspace/cleaning
Cleaning Workspace

/workspace/result
Before-After Result and Export

Optional routes:

/history
Saved cleaning sessions

/project/[id]
Saved project detail

/settings
User settings

==================================================
5. LANDING PAGE FLOW
==================================================

Page: /

Tujuan:
Menjelaskan CleanSet AI secara cepat dan membuat user langsung mencoba upload dataset.

Isi halaman:
- Navbar
- Hero section
- Upload preview card
- Dataset preview dummy
- Feature cards
- How it works section
- CTA section

Navbar:
- Logo: CleanSet AI
- Menu: Product, Features, Workflow, Docs
- Button: Try Demo
- Button: Start Cleaning

Hero:
Headline:
Clean Messy Dataset with AI Precision

Subtitle:
Upload a CSV, detect missing values, get AI-powered method recommendations, apply cleaning, and download a ready-to-use dataset in minutes.

CTA:
Start Cleaning

Upload preview card:
- Drop your CSV file here
- CSV, Missing Values, AI Recommendation, Clean Export
- No account required
- Powered by Gemini
- Private by default

Landing page harus terlihat seperti data cleaning product, bukan generic AI SaaS.

==================================================
6. WORKSPACE UPLOAD FLOW
==================================================

Page:
/workspace

Tujuan:
User upload dataset CSV.

Komponen:
- Workspace sidebar
- Step progress
- Upload dataset panel
- Dataset summary panel

Sidebar steps:
1. Upload Dataset
2. Profile Dataset
3. AI Recommendations
4. Apply Cleaning
5. Export Result

Upload behavior:
- User drag and drop CSV
- User bisa klik browse file
- Sistem validasi file

Validasi file:
- Format harus CSV
- Ukuran maksimal 25MB untuk V1
- File harus punya header kolom
- Tampilkan error kalau file tidak valid

Setelah file dipilih:
Tampilkan:
- Filename
- File size
- Total rows
- Total columns
- Total missing values
- Status: Ready for profiling

Button:
Analyze Dataset

==================================================
7. DATASET PROFILING FLOW
==================================================

Page:
/workspace/profile

Tujuan:
Menampilkan kondisi awal dataset.

Backend menghitung:
- Total rows
- Total columns
- Total missing values
- Missing percentage
- Duplicate rows
- Data type per column
- Unique values per column
- Top values per categorical column
- Mean, median, min, max untuk numeric column
- Deteksi outlier sederhana
- Kemungkinan ID column
- Kemungkinan target column
- Kolom yang berisiko

UI yang ditampilkan:
- Dataset Health Score
- Summary metric cards
- Missing value chart
- Column profiling table
- Dataset preview table
- Issue list

Metric cards:
- Rows
- Columns
- Missing Values
- Duplicate Rows
- Health Score

Column profiling table:
Columns:
- Column Name
- Detected Type
- Missing Count
- Missing Percent
- Unique Values
- Risk Level
- Notes

Risk level:
- Low
- Medium
- High
- Critical

Contoh risk:
- Missing value terlalu tinggi
- Kolom kemungkinan target
- Kolom kemungkinan ID
- Kolom numeric punya outlier
- Kolom date tidak konsisten
- Kolom categorical punya terlalu banyak unique values

==================================================
8. AI RECOMMENDATION FLOW
==================================================

Page:
/workspace/recommendations

Tujuan:
AI memberi rekomendasi metode cleaning untuk setiap kolom bermasalah.

AI tidak menerima seluruh dataset mentah.
Backend hanya mengirim summary dataset ke Gemini.

Data yang dikirim ke AI:
- Nama kolom
- Tipe data
- Missing count
- Missing percent
- Unique count
- Sample values terbatas
- Statistik numeric
- Outlier flag
- Possible ID flag
- Possible target flag
- Duplicate information
- Dataset context summary

AI menghasilkan:
- Dataset understanding
- Cleaning plan
- Recommended method per column
- Confidence score
- Reasoning
- Risk warning
- Alternative method

Recommendation table:
Columns:
- Column
- Type
- Problem
- AI Recommendation
- Confidence
- Reason
- Risk Warning
- Alternative Method

Metode rekomendasi:
- Mean
- Median
- Mode
- Unknown
- Constant Value
- Forward Fill
- Backward Fill
- Interpolation
- Drop Rows
- Drop Column
- Skip Column

Contoh rekomendasi:
- age: Median, karena numeric dan ada outlier
- city: Mode, karena categorical dan missing rendah
- income: Median, karena distribusi bisa skewed
- signup_date: Forward Fill, karena data tanggal berurutan
- churn: Drop Rows, karena kemungkinan target label
- customer_id: Skip, karena kemungkinan ID column

AI risk warning:
- Jangan imputasi target column sembarangan
- Jangan imputasi ID column
- Missing terlalu tinggi perlu review
- Dataset kecil berisiko jika terlalu banyak drop rows
- Data sensitif tidak perlu dikirim mentah ke AI
- Outlier bisa membuat mean tidak stabil

==================================================
9. CLEANING WORKSPACE FLOW
==================================================

Page:
/workspace/cleaning

Tujuan:
User memilih metode cleaning yang akan diterapkan.

UI:
- Cleaning method table
- AI recommendation visible
- Manual method selection
- Constant value input jika memilih constant
- Preview impact
- Apply Cleaning button

Untuk setiap kolom bermasalah:
User bisa:
- Accept AI recommendation
- Change method
- Skip column
- View reason
- View risk warning

Available methods:
1. Mean
2. Median
3. Mode
4. Unknown
5. Constant Value
6. Forward Fill
7. Backward Fill
8. Interpolation
9. Drop Rows
10. Drop Column
11. Skip

Rules:
- Numeric columns bisa pakai mean, median, interpolation, forward fill, backward fill, constant, drop rows, drop column
- Categorical columns bisa pakai mode, unknown, constant, drop rows, drop column
- Date columns bisa pakai forward fill, backward fill, interpolation, drop rows, drop column
- ID columns default skip
- Target columns default drop rows atau warning
- Jika missing percent sangat tinggi, sarankan review atau drop column

Button:
Apply Cleaning

Sebelum apply:
Tampilkan modal confirmation:
- Metode yang akan digunakan
- Kolom yang akan diubah
- Estimasi rows yang akan hilang
- Risk warning penting

==================================================
10. APPLY CLEANING FLOW
==================================================

Backend melakukan:
1. Menerima file/session dataset
2. Menerima pilihan metode user
3. Membersihkan missing values
4. Menghapus rows/columns jika diminta
5. Menghitung ulang dataset profile
6. Membuat cleaned CSV
7. Membuat cleaning report
8. Mengirim hasil ke frontend

Cleaning engine:
- Pandas untuk data processing
- NumPy untuk numeric operation
- scikit-learn opsional untuk advanced imputation nanti

Output backend:
- Cleaned dataset preview
- Cleaned CSV file
- Cleaning report JSON/TXT
- Before-after metrics
- Cleaning log

==================================================
11. RESULT AND EXPORT FLOW
==================================================

Page:
/workspace/result

Tujuan:
Menampilkan hasil akhir cleaning dan menyediakan download.

UI:
- Success state
- Before-after comparison
- Data quality improvement
- Cleaning log
- Cleaned dataset preview
- Download buttons

Before-after metrics:
- Missing Values: before vs after
- Columns with Issues: before vs after
- Duplicate Rows: before vs after
- Rows: before vs after
- Columns: before vs after
- Health Score: before vs after

Download:
- cleaned_dataset.csv
- cleaning_report.txt
- cleaning_log.json

Optional:
- cleaning_report.pdf

Cleaning report berisi:
- Dataset summary
- Problems detected
- AI recommendations
- Methods selected by user
- Changes applied
- Risk warnings
- Before-after comparison
- Timestamp

==================================================
12. ASK YOUR DATASET FEATURE
==================================================

Fitur AI tambahan:
Ask Your Dataset

Lokasi:
- Bisa ada di profile page
- Bisa ada di recommendations page
- Bisa ada sebagai right-side AI assistant panel

User bisa bertanya:
- Kolom mana yang paling bermasalah?
- Apakah dataset ini sudah siap untuk machine learning?
- Kenapa income disarankan median?
- Apakah aman menghapus baris kosong?
- Apa risiko terbesar dari dataset ini?
- Apa yang harus saya lakukan sebelum training model?

AI menjawab berdasarkan dataset summary, bukan mengarang dari dataset mentah.

==================================================
13. TECH STACK
==================================================

Frontend:
- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- lucide-react
- framer-motion
- Recharts

Frontend digunakan untuk:
- Landing page
- Workspace UI
- Upload interface
- Dataset preview
- Recommendation table
- Cleaning method selection
- Before-after charts
- Export UI

Backend:
- Python
- FastAPI
- Pandas
- NumPy
- scikit-learn optional

Backend digunakan untuk:
- CSV upload handling
- CSV validation
- Dataset profiling
- Missing value detection
- Data type detection
- Outlier detection
- Duplicate detection
- Cleaning execution
- CSV export
- Report generation

AI:
- Gemini API
- Google AI Studio

AI digunakan untuk:
- Dataset understanding
- Missing value recommendation
- Cleaning plan
- Risk warning
- Explanation
- Ask Your Dataset

Database:
Optional for V1.
Use Supabase only if adding login/history.

Database digunakan untuk:
- User account
- Saved cleaning session
- Report metadata
- Project history

Authentication:
Optional.
Use Supabase Auth if needed.

Storage:
Optional.
For V1, process files temporarily.
For V2, use Supabase Storage or Google Cloud Storage if saving files.

Deployment:
- Docker
- Google Cloud Run

==================================================
14. RECOMMENDED ARCHITECTURE
==================================================

Frontend:
Next.js

Backend:
FastAPI

Data Processing:
Pandas

AI Recommendation:
Gemini API

Deployment:
Cloud Run

Architecture flow:

User
→ Next.js frontend
→ Upload CSV
→ FastAPI backend
→ Pandas profiling engine
→ Dataset summary
→ Gemini AI recommendation
→ User selects cleaning methods
→ FastAPI cleaning engine
→ Pandas applies cleaning
→ Generate cleaned CSV and report
→ Frontend displays results
→ User downloads files

==================================================
15. FRONTEND DEVELOPMENT PHASES
==================================================

Phase 1:
Landing page
- Navbar
- Hero
- Upload preview card
- Dataset preview dummy
- Feature cards

Phase 2:
Workspace upload page
- Sidebar steps
- Upload panel
- Summary panel
- Dummy selected file state

Phase 3:
Dataset profiling page
- Health score
- Metrics
- Missing value chart
- Column profile table
- Dataset preview table

Phase 4:
AI recommendations page
- AI dataset summary
- Recommendation table
- Confidence score
- Risk warning
- Cleaning plan

Phase 5:
Cleaning workspace page
- Method selector per column
- Accept AI recommendation
- Manual override
- Preview impact
- Apply cleaning confirmation

Phase 6:
Result page
- Before-after metrics
- Cleaned data preview
- Cleaning log
- Download buttons

Phase 7:
Responsive polish
- Mobile layout
- Tablet layout
- Table horizontal scroll
- Loading states
- Empty states
- Error states

==================================================
16. BACKEND DEVELOPMENT PHASES
==================================================

Phase 1:
FastAPI setup
- Health check endpoint
- Upload CSV endpoint
- File validation

Phase 2:
Dataset profiling
- Read CSV with pandas
- Detect rows and columns
- Detect missing values
- Detect data types
- Detect duplicates
- Detect basic outliers
- Generate summary JSON

Phase 3:
AI recommendation
- Send dataset summary to Gemini
- Receive structured recommendation JSON
- Validate AI output
- Fallback to rule-based recommendation if AI fails

Phase 4:
Cleaning engine
- Apply selected methods
- Handle mean, median, mode, unknown, constant
- Handle drop rows and drop columns
- Handle forward fill and backward fill
- Handle interpolation for numeric/time-series data

Phase 5:
Export
- Generate cleaned CSV
- Generate report TXT/JSON
- Return downloadable files

==================================================
17. MVP SCOPE
==================================================

V1 must support:
- CSV upload
- File validation
- Dataset profiling
- Missing value detection
- AI method recommendation
- Manual method selection
- Apply cleaning
- Before-after comparison
- Download cleaned CSV
- Download cleaning report
- Deploy to Cloud Run

V1 should not include:
- Login
- Database
- Excel upload
- Very large datasets
- Full machine learning training
- Collaboration
- Payment
- Complex user dashboard

==================================================
18. OPTIONAL V2 FEATURES
==================================================

Add later:
- Login with Supabase Auth
- Save project
- Cleaning history
- PDF report
- Excel support
- Google Cloud Storage
- Advanced KNN imputation
- More advanced outlier handling
- Data type correction
- Duplicate row removal options
- Ask Your Dataset chat panel
- Public demo dataset examples

==================================================
19. DESIGN DIRECTION
==================================================

The UI should feel like:
- Clean data laboratory
- Professional dataset workspace
- Modern SaaS product
- Minimal but not empty
- Premium and practical

Avoid:
- Generic AI gradient landing page
- Random purple/blue blobs
- Too many glowing cards
- Fake AI chatbot look
- Overly playful design

Use:
- White surfaces
- Soft gray background
- Thin borders
- Rounded cards
- Subtle spreadsheet grid texture
- Clean black typography
- Small Gemini sparkle accent
- Data tables
- Health score cards
- Missing value indicators
- Before-after comparison

==================================================
20. FINAL PRODUCT PROMISE
==================================================

CleanSet AI promise:

Upload a messy CSV, understand its data quality, get AI-powered cleaning recommendations, control every method, apply safe cleaning, and export a cleaner dataset with a clear report.

The product should feel useful even without login.
The AI should assist, not force decisions.
The user should always understand why a method is recommended.