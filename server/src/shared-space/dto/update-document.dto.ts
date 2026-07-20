import { PartialType } from '@nestjs/swagger';
import { CreateDocumentDto } from './create-document.dto';

/** Payload to update a shared document. All fields optional. */
export class UpdateDocumentDto extends PartialType(CreateDocumentDto) {}
