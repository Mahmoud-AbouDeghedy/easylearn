import { IsMongoId } from 'class-validator';

export class EnrollDto {
  // IsMongoId rejects anything that is not a valid Mongo ObjectId string, so we
  // never pass junk to the database.
  @IsMongoId()
  courseId: string;
}
