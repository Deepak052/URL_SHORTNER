import {
  getMyCollectionsService,
  createCollectionService,
  updateCollectionService,
  deleteCollectionService,
  getPublicCollectionService,
} from "../services/collectionService.js";

export const getMyCollections = async (req, res, next) => {
  try {
    const data = await getMyCollectionsService(req.user.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

export const createCollection = async (req, res, next) => {
  try {
    const data = await createCollectionService(req.user.id, req.body);
    return res.status(201).json({
      success: true,
      message: "Bio page created successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCollection = async (req, res, next) => {
  try {
    const data = await updateCollectionService(req.user.id, req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: "Bio page updated successfully.",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCollection = async (req, res, next) => {
  try {
    await deleteCollectionService(req.user.id, req.params.id);
    return res.status(200).json({
      success: true,
      message: "Bio page deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const getPublicCollection = async (req, res, next) => {
  try {
    const data = await getPublicCollectionService(req.params.slug);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
