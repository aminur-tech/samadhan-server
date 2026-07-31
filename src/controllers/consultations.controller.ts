import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import * as consultationsService from "../services/consultations.service";

export async function create(req: AuthenticatedRequest, res: Response) {
  const consultation = await consultationsService.createConsultation(req.user.id, req.body);
  res.status(201).json(consultation);
}

export async function list(req: AuthenticatedRequest, res: Response) {
  const consultations = await consultationsService.listConsultationsForUser(req.user.id);
  res.json(consultations);
}

export async function updateStatus(req: AuthenticatedRequest, res: Response) {
  const consultation = await consultationsService.updateConsultationStatus(
    req.user.id,
    req.user.role,
    req.params.id,
    req.body.status
  );
  res.json(consultation);
}
