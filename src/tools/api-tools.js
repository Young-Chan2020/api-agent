import { callFixedApi } from "../services/api-client.js";

// First MVP: create a user through JSONPlaceholder's POST /users endpoint.
// JSONPlaceholder's User schema has no age field; do not invent or send it.
export const toolDefinitions = [
  {
    type: "function",
    function: {
      name: "createUser",
      description: "Create a user with JSONPlaceholder. Required fields are name, username, and email. Optional supported fields are phone and website. If a required field is missing, ask the user instead of guessing. This writes to the test API and requires explicit confirmation.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", description: "The person's full name." },
          username: { type: "string", description: "A username. Do not invent one; ask if the user did not provide it." },
          email: { type: "string", description: "The user's email address." },
          phone: { type: "string", description: "Optional phone number." },
          website: { type: "string", description: "Optional website." }
        },
        required: ["name", "username", "email"],
        additionalProperties: false
      }
    }
  }
];

function requireString(value, name) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${name} must be a non-empty string.`);
  }
}

const definitions = {
  createUser: {
    write: true,
    method: "POST",
    path: "/users",
    validate(args) {
      requireString(args.name, "name");
      requireString(args.username, "username");
      requireString(args.email, "email");
      if (args.phone !== undefined) requireString(args.phone, "phone");
      if (args.website !== undefined) requireString(args.website, "website");
    },
    run(args) {
      const body = {
        name: args.name,
        username: args.username,
        email: args.email
      };
      if (args.phone !== undefined) body.phone = args.phone;
      if (args.website !== undefined) body.website = args.website;
      return callFixedApi({ method: "POST", path: "/users", body });
    }
  }
};

export function getTool(name) {
  const tool = definitions[name];
  if (!tool) throw new Error(`Tool is not allowed: ${name}`);
  return tool;
}
