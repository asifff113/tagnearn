# Database Setup Guide

You need a PostgreSQL database to run Tag&Earn. Here are your options:

## Option 1: Supabase (Recommended for Production)

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Go to Project Settings → Database
4. Copy the "Connection String" (URI format)
5. Update your `backend/.env` file:
   ```
   DATABASE_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
   ```

## Option 2: Local PostgreSQL

### Windows:
1. Download PostgreSQL from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/)
2. Install and set password during installation
3. Open pgAdmin or use command line:
   ```powershell
   psql -U postgres
   CREATE DATABASE tagandearn;
   ```
4. Update your `backend/.env`:
   ```
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/tagandearn?schema=public"
   ```

### Using Docker:
```bash
docker run --name tagandearn-db -e POSTGRES_PASSWORD=password -e POSTGRES_DB=tagandearn -p 5432:5432 -d postgres:15
```

## After Setting Up Database

1. Navigate to backend folder:
   ```powershell
   cd "d:\projects\Tag and earn\backend"
   ```

2. Run Prisma migrations to create tables:
   ```powershell
   npm run db:migrate
   ```

3. (Optional) Seed the database with sample data:
   ```powershell
   npm run db:seed
   ```

4. Start the backend server:
   ```powershell
   npm run dev
   ```

## Troubleshooting

- **Connection refused**: Make sure PostgreSQL is running
- **Authentication failed**: Check your password in DATABASE_URL
- **Database doesn't exist**: Create it using pgAdmin or command line
- **Port already in use**: Another PostgreSQL instance might be running

## Important Files

- **Save your logo**: Replace `frontend/public/logo.png` with your actual logo image file
- The placeholder file needs to be replaced with your real logo image

## Next Steps

After database is set up and migrations are run:
1. The input fields should now show your text (fixed CSS issue)
2. You can register new accounts
3. Data will be saved to your PostgreSQL database
