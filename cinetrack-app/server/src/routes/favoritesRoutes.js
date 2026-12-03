const express = require("express");
const { ObjectId } = require("mongodb");
const { authMiddleware } = require("../middleware/authMiddleware");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { validate } = require("../middleware/validate");
const { favoriteItemSchema } = require("../validation/schemas");

module.exports = (favoritesCollection, demoFavoritesCollection, demoUsersCollection) => {
  const router = express.Router();

  const getFavoritesCollection = async (userId) => {
    const demoUser = await demoUsersCollection.findOne({ _id: new ObjectId(userId) });
    return demoUser ? demoFavoritesCollection : favoritesCollection;
  };

  router.get(
    "/",
    authMiddleware,
    asyncHandler(async (req, res) => {
      const collection = await getFavoritesCollection(req.userId);
      const favorites = await collection
        .find({ userId: req.userId }, { projection: { _id: 0, userId: 0, createdAt: 0 } })
        .sort({ createdAt: -1 })
        .toArray();
      res.json(favorites);
    })
  );

  router.put(
    "/",
    authMiddleware,
    validate(favoriteItemSchema),
    asyncHandler(async (req, res) => {
      const collection = await getFavoritesCollection(req.userId);
      const favorite = {
        ...req.body,
        userId: req.userId,
        createdAt: new Date(),
      };

      await collection.replaceOne(
        { id: favorite.id, media_type: favorite.media_type, userId: req.userId },
        favorite,
        { upsert: true }
      );
      res.status(200).json(favorite);
    })
  );

  router.delete(
    "/:mediaType/:id",
    authMiddleware,
    asyncHandler(async (req, res) => {
      const id = Number(req.params.id);
      const { mediaType } = req.params;
      if (!["movie", "tv"].includes(mediaType) || !Number.isSafeInteger(id) || id <= 0) {
        throw new AppError("Invalid ID format.", 400);
      }

      const collection = await getFavoritesCollection(req.userId);
      await collection.deleteOne({ id, media_type: mediaType, userId: req.userId });
      res.status(204).send();
    })
  );

  return router;
};
