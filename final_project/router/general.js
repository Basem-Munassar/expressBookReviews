const express = require('express');
const axios = require("axios");
let books = require("./booksdb.js");
let users = require("./auth_users.js").users;
const public_users = express.Router();
const internalBooksApiUrl =
  process.env.INTERNAL_BOOKS_API_URL || "http://127.0.0.1:5000/_internal/books";

const requestBookData = async (params) => {
  const response = await axios.get(internalBooksApiUrl, { params, timeout: 5000 });
  return response.data;
};

const sendBookServiceError = (res, error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error("Book service request failed:", message);
  return res.status(502).json({ message: "Book service is unavailable." });
};


public_users.post("/register", (req,res) => {
  const { username, password } = req.body || {};

  if (typeof username !== "string" || !username.trim() ||
      typeof password !== "string" || !password.trim()) {
    return res.status(400).json({ message: "Unable to register user." });
  }

  if (users.some((user) => user.username === username)) {
    return res.status(409).json({ message: "User already exists!" });
  }

  users.push({ username, password });
  return res.status(200).json({
    message: "User successfully registered. Now you can login",
  });
});

public_users.get("/_internal/books", (req, res) => {
  const { by, value } = req.query;
  if (by === undefined) {
    return res.json(books);
  }

  if (typeof by !== "string" || typeof value !== "string") {
    return res.status(400).json({ message: "Invalid book query." });
  }

  const allBooks = Object.keys(books).map((isbn) => books[isbn]);
  if (by === "isbn") {
    const book = Object.prototype.hasOwnProperty.call(books, value)
      ? books[value]
      : null;
    return res.json(book);
  }
  if (by === "author") {
    return res.json(allBooks.filter((book) => book.author === value));
  }
  if (by === "title") {
    return res.json(allBooks.filter((book) => book.title === value));
  }

  return res.status(400).json({ message: "Unsupported book query." });
});

// Get the book list available in the shop
public_users.get('/', async function (req, res) {
  try {
    const books = await requestBookData({});
    return res.send(JSON.stringify(books, null, 4));
  } catch (error) {
    return sendBookServiceError(res, error);
  }
});

// Get book details based on ISBN
public_users.get('/isbn/:isbn', async function (req, res) {
  try {
    const book = await requestBookData({ by: "isbn", value: req.params.isbn });
    if (!book) {
      return res.status(404).json({ message: "Book not found." });
    }
    return res.json(book);
  } catch (error) {
    return sendBookServiceError(res, error);
  }
 });

// Get book details based on author
public_users.get('/author/:author', async function (req, res) {
  try {
    const matchingBooks = await requestBookData({
      by: "author",
      value: req.params.author,
    });
    return res.json(matchingBooks);
  } catch (error) {
    return sendBookServiceError(res, error);
  }
});

// Get all books based on title
public_users.get('/title/:title', async function (req, res) {
  try {
    const matchingBooks = await requestBookData({
      by: "title",
      value: req.params.title,
    });
    return res.json(matchingBooks);
  } catch (error) {
    return sendBookServiceError(res, error);
  }
});

// Get book review
public_users.get('/review/:isbn',function (req, res) {
  const book = books[req.params.isbn];
  if (!book) {
    return res.status(404).json({ message: "Book not found." });
  }
  return res.json(book.reviews);
});

module.exports.general = public_users;
