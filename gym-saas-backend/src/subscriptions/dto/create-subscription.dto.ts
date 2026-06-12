import { ArrayMinSize, ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class CreateSubscriptionDto {
  @IsUUID('4')
  athleteId: string;

  @IsArray()
  @ArrayUnique()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  serviceIds: string[];
}
