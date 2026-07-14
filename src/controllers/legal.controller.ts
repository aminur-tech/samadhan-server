import { Request, Response } from "express";
import { AppError } from "../middleware/error.middleware";
import * as legalService from "../services/legal.service";

export async function create(req: Request, res: Response) {
  const legalCase = await legalService.createLegalCase(req.user!.id, req.body);
  res.status(201).json(legalCase);
}

export async function list(req: Request, res: Response) {
  const cases = await legalService.listLegalCases(req.user!.id);
  res.json(cases);
}

export async function getById(req: Request, res: Response) {
  const legalCase = await legalService.getLegalCaseById(req.user!.id, req.params.id);
  if (!legalCase) throw new AppError("Legal case not found", 404);
  res.json(legalCase);
}
