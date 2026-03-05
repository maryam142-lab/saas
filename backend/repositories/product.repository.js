import Product from "../models/Product.js";

export const findById = (id, tenantId) => {
  return Product.findOne({ _id: id, tenantId, deletedAt: null }).lean();
};

export const updateQuantity = (id, tenantId, quantityChange, session) => {
  const filter = { _id: id, tenantId, deletedAt: null };

  if (quantityChange < 0) {
    filter.quantity = { $gte: Math.abs(quantityChange) };
  }

  return Product.findOneAndUpdate(filter, { $inc: { quantity: quantityChange } }, { new: true, session });
};
