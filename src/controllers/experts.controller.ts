import { Request, Response } from "express";
import * as consultationsService from "../services/consultations.service";

export async function list(req: Request, res: Response) {
  const specialty = typeof req.query.specialty === "string" ? req.query.specialty : undefined;
  const experts = await consultationsService.listExperts(specialty);
  res.json(experts);
}

export async function createProfile(req: Request, res: Response) {
  const expert = await consultationsService.createExpertProfile(
    req.user!.id,
    req.body.specialty
  );
  res.status(201).json(expert);
}
