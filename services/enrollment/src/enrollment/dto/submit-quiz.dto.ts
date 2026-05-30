import { ArrayMaxSize, IsArray, IsInt, Min } from 'class-validator';

export class SubmitQuizDto {
  // One chosen option index per question, in question order.
  @IsArray()
  @ArrayMaxSize(50)
  @IsInt({ each: true })
  @Min(0, { each: true })
  answers: number[];
}
