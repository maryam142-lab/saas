import swaggerJSDoc from "swagger-jsdoc";

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Stock SaaS API",
      version: "1.0.0",
      description: "Multi-tenant stock management API",
    },
    servers: [{ url: "http://localhost:5000/api/v1" }],
  },
  apis: ["./routes/*.js"],
};

export const swaggerSpec = swaggerJSDoc(swaggerOptions);

