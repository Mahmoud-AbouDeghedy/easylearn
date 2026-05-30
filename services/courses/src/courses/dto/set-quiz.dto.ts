/**
 * Setting the quiz replaces ALL questions at once. We use nested DTOs so each
 * question is validated too. @ValidateNested + @Type tell class-validator to
 * dive into the array and check each item (otherwise it only checks the array).
 */
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class QuizQuestionDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  text: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(6)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  options: string[];

  @IsInt()
  @Min(0)
  correctIndex: number;
}

export class SetQuizDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionDto)
  questions: QuizQuestionDto[];
}
