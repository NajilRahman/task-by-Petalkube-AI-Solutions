how to run this project
===

simple full-stack app for managing stock across stores.

features
---
- jwt login/register with roles (admin/shopper)
- admin can adjust stock and transfer. shopper is read-only
- stock can never go below zero
- atomic transfers between stores
- low stock filter (pass threshold query param in api)

prerequisites
---
- nodejs v16+
- mongodb (local or atlas)

setup and run
---

backend:
1 cd backend
2 npm install
3 cp .env.example .env (fill db url and secret)
4 npm start (runs on port 5000) or npm run dev for nodemon

frontend:
1 cd frontend
2 npm install
3 npm run dev (runs on port 5173)

running tests
---
run backend tests using:
cd backend
npm test

the tests use mongodb-memory-server to spin up a mock replica set so you dont need to set up a database to run tests.
