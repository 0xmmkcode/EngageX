// MongoDB initialization script
db = db.getSiblingDB('admin');

// Create the user in admin database
db.createUser({
  user: "mouad",
  pwd: "mouad",
  roles: [
    { role: "userAdminAnyDatabase", db: "admin" },
    { role: "readWriteAnyDatabase", db: "admin" },
    { role: "dbAdminAnyDatabase", db: "admin" }
  ]
});

// Switch to the application database
db = db.getSiblingDB('engagement_bot');

// Create a user for the application database
db.createUser({
  user: "mouad",
  pwd: "mouad",
  roles: [
    { role: "readWrite", db: "engagement_bot" },
    { role: "dbAdmin", db: "engagement_bot" }
  ]
});

print("MongoDB users created successfully"); 