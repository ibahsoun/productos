import { PartialType } from '@nestjs/swagger';
import { CreateFinanceEntryDto } from './create-finance-entry.dto';

/** Payload to update a finance entry. All fields optional, same validations as create. */
export class UpdateFinanceEntryDto extends PartialType(CreateFinanceEntryDto) {}
