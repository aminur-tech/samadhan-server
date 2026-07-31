import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import * as crisisService from "../services/crisis.service";

export async function create(req: AuthenticatedRequest, res: Response) {
  const report = await crisisService.createCrisisReport(req.user.id, req.body);
  res.status(201).json(report);
}

export async function list(req: AuthenticatedRequest, res: Response) {
  const reports = await crisisService.listCrisisReports(req.user.id);
  res.json(reports);
}

export async function getById(req: AuthenticatedRequest, res: Response) {
  const report = await crisisService.getCrisisReportById(req.user.id, req.params.id);
  if (!report) throw new AppError("Crisis report not found", 404);
  res.json(report);
}

export async function resolve(req: AuthenticatedRequest, res: Response) {
  const report = await crisisService.resolveCrisisReport(
    req.user.id,
    req.params.id,
    req.body.resolved
  );
  if (!report) throw new AppError("Crisis report not found", 404);
  res.json(report);
}
