import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import * as legalService from "../services/legal.service";

export async function create(req: AuthenticatedRequest, res: Response) {
  const legalCase = await legalService.createLegalCase(req.user.id, req.body);
  res.status(201).json(legalCase);
}

export async function list(req: AuthenticatedRequest, res: Response) {
  const cases = await legalService.listLegalCases(req.user.id);
  res.json(cases);
}

export async function getById(req: AuthenticatedRequest, res: Response) {
  const legalCase = await legalService.getLegalCaseById(req.user.id, req.params.id);
  if (!legalCase) throw new AppError("Legal case not found", 404);
  res.json(legalCase);
}
