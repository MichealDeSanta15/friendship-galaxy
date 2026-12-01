import { handleApiRequest } from './_handler.mjs';

export default async function handler(req, res) {
  await handleApiRequest(req, res);
}
