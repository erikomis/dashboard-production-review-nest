import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Observable, Subject, interval, merge } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';
import { Review } from './entities/review.entity';

export interface SseEvent {
  data: string;
  type?: string;
  id?: string;
}

@Injectable()
export class ReviewSseService implements OnModuleDestroy {
  private readonly destroy$ = new Subject<void>();
  private readonly reviewSubject = new Subject<Review>();

  emit(review: Review): void {
    this.reviewSubject.next(review);
  }

  getStream(): Observable<SseEvent> {
    const reviews$ = this.reviewSubject.asObservable().pipe(
      map((review) => ({
        type: 'review-created',
        data: JSON.stringify(review),
        id: review.id,
      })),
    );

    const heartbeat$ = interval(15_000).pipe(
      map(() => ({ type: 'heartbeat', data: 'ping' })),
    );

    return merge(reviews$, heartbeat$).pipe(takeUntil(this.destroy$));
  }

  onModuleDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
