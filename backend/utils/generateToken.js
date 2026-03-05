import jwt from "jsonwebtoken";

const generateToken = (id) => {
  const expiresIn = process.env.ACCESS_TOKEN_TTL || "15m";
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn });
};

export default generateToken;
