import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { CATEGORIES, type Category } from '../event.entity.js';

export const SORT_FIELDS = ['startsAt', 'title', 'createdAt'] as const;
export type SortField = (typeof SORT_FIELDS)[number];

export const SORT_ORDERS = ['asc', 'desc'] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export const DEFAULT_LIST_EVENTS_QUERY = {
  sort: 'startsAt' as SortField,
  order: 'asc' as SortOrder,
  page: 1,
  pageSize: 10,
} as const;

// GET /events?category=talk&search=lab&sort=title&order=asc&page=2&pageSize=10
// Query values always arrive as strings: @Type(() => Number) turns "2" into 2.
export class ListEventsQuery {
  @IsOptional()
  @IsIn(CATEGORIES)
  category?: Category;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(SORT_FIELDS)
  sort?: SortField = DEFAULT_LIST_EVENTS_QUERY.sort;

  @IsOptional()
  @IsIn(SORT_ORDERS)
  order?: SortOrder = DEFAULT_LIST_EVENTS_QUERY.order;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = DEFAULT_LIST_EVENTS_QUERY.page;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number = DEFAULT_LIST_EVENTS_QUERY.pageSize;
}
