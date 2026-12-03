process.env.MONGO_URI = "mongodb://localhost/favorites-test";
process.env.JWT_SECRET = "favorites-route-test-secret";
process.env.INVITE_CODES = "TEST";
process.env.REDIS_URL = "";

const { after, before, beforeEach, test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const { errorHandler } = require("../src/middleware/errorHandler");
const { JWT_SECRET } = require("../src/middleware/authMiddleware");
const favoritesRoutes = require("../src/routes/favoritesRoutes");

const userId = "507f1f77bcf86cd799439011";
const otherUserId = "507f1f77bcf86cd799439012";
const records = new Map();
const keyFor = (mediaType, id, owner) => `${owner}:${mediaType}:${id}`;

const favoritesCollection = {
  find: ({ userId: owner }) => {
    const items = [...records.values()].filter((item) => item.userId === owner);
    return {
      sort() {
        return this;
      },
      toArray: async () => items.map(({ userId: _userId, createdAt: _createdAt, ...item }) => item),
    };
  },
  replaceOne: async (filter, item) => {
    records.set(keyFor(filter.media_type, filter.id, filter.userId), item);
  },
  deleteOne: async (filter) => ({
    deletedCount: records.delete(keyFor(filter.media_type, filter.id, filter.userId)) ? 1 : 0,
  }),
};

const demoUsersCollection = { findOne: async () => null };
const app = express();
app.use(express.json());
app.use(
  "/api/favorites",
  favoritesRoutes(favoritesCollection, favoritesCollection, demoUsersCollection)
);
app.use(errorHandler);

let server;
let baseUrl;

const tokenFor = (id = userId) => jwt.sign({ userId: id }, JWT_SECRET);
const authHeaders = (id = userId) => ({
  Authorization: `Bearer ${tokenFor(id)}`,
  "Content-Type": "application/json",
});
const movie = {
  id: 603,
  media_type: "movie",
  title: "The Matrix",
  overview: "A computer hacker learns the truth about reality.",
  poster_path: "/matrix.jpg",
  backdrop_path: null,
  release_date: "1999-03-31",
};

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api/favorites`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

beforeEach(() => {
  records.clear();
});

test("requires authentication", async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 401);
});

test("rejects favorites without the required media title", async () => {
  const response = await fetch(baseUrl, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ ...movie, title: undefined }),
  });
  assert.equal(response.status, 400);
});

test("creates favorites idempotently and isolates them by user", async () => {
  const firstSave = await fetch(baseUrl, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(movie),
  });
  const secondSave = await fetch(baseUrl, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(movie),
  });

  assert.equal(firstSave.status, 200);
  assert.equal(secondSave.status, 200);
  assert.equal(records.size, 1);

  const ownFavorites = await fetch(baseUrl, { headers: authHeaders() });
  assert.deepEqual(await ownFavorites.json(), [movie]);

  const otherFavorites = await fetch(baseUrl, { headers: authHeaders(otherUserId) });
  assert.deepEqual(await otherFavorites.json(), []);

  const sameIdTvShow = {
    ...movie,
    media_type: "tv",
    title: undefined,
    name: "The Matrix",
  };
  const tvSave = await fetch(baseUrl, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(sameIdTvShow),
  });
  assert.equal(tvSave.status, 200);
  assert.equal(records.size, 2);
});

test("removes a favorite and treats repeat deletion as successful", async () => {
  records.set(keyFor(movie.media_type, movie.id, userId), { ...movie, userId });

  const firstDelete = await fetch(`${baseUrl}/${movie.media_type}/${movie.id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const secondDelete = await fetch(`${baseUrl}/${movie.media_type}/${movie.id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });

  assert.equal(firstDelete.status, 204);
  assert.equal(secondDelete.status, 204);
  assert.equal(records.size, 0);
});
