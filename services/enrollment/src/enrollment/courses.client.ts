/**
 * CoursesClient - how the Enrollment service talks to the Courses service.
 * ============================================================================
 * This is SYNCHRONOUS service-to-service communication (a direct HTTP call),
 * as opposed to the ASYNCHRONOUS events we send over RabbitMQ.
 *
 * When do you use which?
 *   - Need an answer right now to continue (e.g. "what are the quiz answers so I
 *     can grade this")? -> a direct call, like here.
 *   - Just announcing something happened and don't need a reply? -> an event.
 *
 * We call the Courses service's INTERNAL endpoint and send the shared
 * x-internal-key so it trusts us. We use Node's built-in fetch (Node 18+), so
 * no extra HTTP library is needed.
 */
import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

// The shape we rely on from the Courses service (full course, with answers).
export interface FullCourseLesson {
  _id: string;
  title: string;
  order: number;
}
export interface FullCourseQuestion {
  _id: string;
  text: string;
  options: string[];
  correctIndex: number;
}
export interface FullCourse {
  id: string;
  title: string;
  authorId: string;
  status: string;
  passingScore: number;
  lessons: FullCourseLesson[];
  questions: FullCourseQuestion[];
}

@Injectable()
export class CoursesClient {
  private readonly baseUrl = process.env.COURSES_SERVICE_URL ?? 'http://localhost:4002';
  private readonly internalKey = process.env.INTERNAL_API_KEY ?? '';

  async getCourse(courseId: string): Promise<FullCourse> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/internal/courses/${courseId}`, {
        headers: { 'x-internal-key': this.internalKey },
      });
    } catch {
      // The courses service is unreachable (down / network error).
      throw new ServiceUnavailableException('Courses service is unavailable');
    }

    if (response.status === 404) {
      throw new NotFoundException('Course not found');
    }
    if (!response.ok) {
      throw new ServiceUnavailableException('Could not load course');
    }
    return (await response.json()) as FullCourse;
  }
}
