import { BookingStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { formatMoney } from '../utils/money';
import { toBookingDto, type BookingDto } from './booking.service';
import { toEventDto, type EventDto } from './event.service';

export interface AdminDashboardDto {
  stats: {
    totalEvents: number;
    totalUpcomingEvents: number;
    soldOutUpcomingEvents: number;
    totalSeatsAvailable: number;
    totalConfirmedBookings: number;
    totalCancelledBookings: number;
    totalTicketsSold: number;
    grossConfirmedRevenue: string;
  };
  lowCapacityEvents: EventDto[];
  recentBookings: BookingDto[];
}

const LOW_CAPACITY_THRESHOLD = 20;

export class AdminService {
  async getDashboardSummary(): Promise<AdminDashboardDto> {
    const now = new Date();
    const activeWhere = { deletedAt: null };
    const upcomingActiveWhere = {
      deletedAt: null,
      dateTime: { gt: now },
    };

    const [
      totalEvents,
      upcomingEventAgg,
      soldOutUpcomingEvents,
      confirmedBookingAgg,
      totalCancelledBookings,
      lowCapacityRows,
      recentBookingRows,
    ] = await Promise.all([
      prisma.event.count({ where: activeWhere }),
      prisma.event.aggregate({
        where: upcomingActiveWhere,
        _count: { id: true },
        _sum: { seatsAvailable: true },
      }),
      prisma.event.count({
        where: {
          ...upcomingActiveWhere,
          seatsAvailable: 0,
        },
      }),
      prisma.booking.aggregate({
        where: { status: BookingStatus.CONFIRMED },
        _count: { id: true },
        _sum: { tickets: true, totalPrice: true },
      }),
      prisma.booking.count({
        where: { status: BookingStatus.CANCELLED },
      }),
      prisma.event.findMany({
        where: {
          ...upcomingActiveWhere,
          seatsAvailable: { lte: LOW_CAPACITY_THRESHOLD },
        },
        orderBy: [{ seatsAvailable: 'asc' }, { dateTime: 'asc' }],
        take: 6,
      }),
      prisma.booking.findMany({
        include: {
          event: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: { bookingDateTime: 'desc' },
        take: 8,
      }),
    ]);

    return {
      stats: {
        totalEvents,
        totalUpcomingEvents: upcomingEventAgg._count.id,
        soldOutUpcomingEvents,
        totalSeatsAvailable: upcomingEventAgg._sum.seatsAvailable ?? 0,
        totalConfirmedBookings: confirmedBookingAgg._count.id,
        totalCancelledBookings,
        totalTicketsSold: confirmedBookingAgg._sum.tickets ?? 0,
        grossConfirmedRevenue: formatMoney(confirmedBookingAgg._sum.totalPrice ?? 0),
      },
      lowCapacityEvents: lowCapacityRows.map(toEventDto),
      recentBookings: recentBookingRows.map(toBookingDto),
    };
  }
}

export const adminService = new AdminService();
