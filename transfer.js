const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Account = require("../models/Account");
const TransactionLog = require("../models/TransactionLog");

/* CREATE ACCOUNT */
router.post("/createAccount", async (req, res) => {
  try {
    const { name, balance } = req.body;

    const account = new Account({
      name,
      balance
    });

    await account.save();

    res.json(account);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/* VIEW ACCOUNTS */
router.get("/accounts", async (req, res) => {
  const accounts = await Account.find();
  res.json(accounts);
});

/* TRANSFER MONEY */
router.post("/transfer", async (req, res) => {

  const session = await mongoose.startSession();
  session.startTransaction();

  try {

    const { fromId, toId, amount } = req.body;

    const sender = await Account.findById(fromId).session(session);
    const receiver = await Account.findById(toId).session(session);

    if (!sender || !receiver)
      throw new Error("Account not found");

    if (sender.balance < amount)
      throw new Error("Insufficient balance");

    sender.balance -= amount;
    receiver.balance += amount;

    await sender.save({ session });
    await receiver.save({ session });

    await TransactionLog.create([{
      fromAccount: sender.name,
      toAccount: receiver.name,
      amount,
      status: "SUCCESS"
    }], { session });

    await session.commitTransaction();
    session.endSession();

    res.json({ message: "Transfer successful" });

  } catch (error) {

    await session.abortTransaction();
    session.endSession();

    res.status(400).json({ error: error.message });
  }

});

module.exports = router;
