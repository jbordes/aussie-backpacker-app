import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for trip creation
const createTripSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(10).max(2000),
  maxParticipants: z.number().min(2).max(20),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  estimatedCost: z.number().optional(),
  difficulty: z.enum(['EASY', 'MODERATE', 'CHALLENGING', 'EXTREME']).default('EASY'),
  meetingPoint: z.string().min(5),
  meetingCoords: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
  vehicleRequired: z.boolean().default(false),
  vehicleProvided: z.boolean().default(false),
  vehicleDetails: z.object({
    type: z.string(),
    capacity: z.number(),
    features: z.array(z.string()),
  }).optional(),
  ageRestriction: z.string().optional(),
  genderRestriction: z.enum(['MALE_ONLY', 'FEMALE_ONLY', 'MIXED']).optional(),
  tags: z.array(z.string()).default([]),
  requiresApproval: z.boolean().default(true),
  autoApprove: z.boolean().default(false),
  itinerary: z.object({
    stops: z.array(z.object({
      name: z.string(),
      description: z.string().optional(),
      address: z.string(),
      coordinates: z.object({
        lat: z.number(),
        lng: z.number(),
      }),
      arrivalDate: z.string().datetime().optional(),
      departureDate: z.string().datetime().optional(),
      duration: z.number().optional(),
      stopType: z.enum(['DESTINATION', 'REST_STOP', 'FUEL_STOP', 'OVERNIGHT', 'ACTIVITY']).default('DESTINATION'),
      accommodations: z.array(z.object({
        name: z.string(),
        type: z.enum(['CAMPING', 'HOSTEL', 'HOTEL', 'AIRBNB', 'FRIENDS_FAMILY', 'VAN_LIFE', 'FREE_CAMPING']),
        address: z.string().optional(),
        pricePerNight: z.number().optional(),
        amenities: z.array(z.string()).default([]),
        website: z.string().optional(),
        bookingUrl: z.string().optional(),
      })).default([]),
      activities: z.array(z.object({
        name: z.string(),
        description: z.string().optional(),
        type: z.string(),
        duration: z.number().optional(),
        cost: z.number().optional(),
        website: z.string().optional(),
        bookingRequired: z.boolean().default(false),
      })).default([]),
    })),
  }),
});

// Query parameters schema for trip listing
const getTripQuerySchema = z.object({
  page: z.string().transform(Number).default('1'),
  limit: z.string().transform(Number).default('10'),
  search: z.string().optional(),
  difficulty: z.enum(['EASY', 'MODERATE', 'CHALLENGING', 'EXTREME']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  maxCost: z.string().transform(Number).optional(),
  tags: z.string().optional(), // Comma-separated tags
  location: z.string().optional(),
  radius: z.string().transform(Number).optional(), // Radius in km
  lat: z.string().transform(Number).optional(),
  lng: z.string().transform(Number).optional(),
});

// GET /api/trips - List trips with filtering and pagination
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(request.url);
    const params = Object.fromEntries(url.searchParams);
    const query = getTripQuerySchema.parse(params);

    // Build where clause
    const where: any = {
      isPublic: true,
      status: { in: ['PLANNING', 'OPEN'] },
      startDate: { gte: new Date() }, // Only future trips
    };

    // Search filter
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        { tags: { hasSome: [query.search] } },
      ];
    }

    // Difficulty filter
    if (query.difficulty) {
      where.difficulty = query.difficulty;
    }

    // Date range filters
    if (query.startDate) {
      where.startDate = { gte: new Date(query.startDate) };
    }
    if (query.endDate) {
      where.endDate = { lte: new Date(query.endDate) };
    }

    // Cost filter
    if (query.maxCost) {
      where.estimatedCost = { lte: query.maxCost };
    }

    // Tags filter
    if (query.tags) {
      const tags = query.tags.split(',').map(tag => tag.trim());
      where.tags = { hasSome: tags };
    }

    // Location-based filtering (if coordinates provided)
    // This would typically use PostGIS or similar for accurate distance calculations
    // For now, we'll implement a basic bounding box filter

    const skip = (query.page - 1) * query.limit;

    const [trips, totalCount] = await Promise.all([
      prisma.trip.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: [
          { createdAt: 'desc' },
          { startDate: 'asc' },
        ],
        include: {
          creator: {
            select: {
              id: true,
              name: true,
              username: true,
              avatar: true,
              travelExperience: true,
            },
          },
          participants: {
            select: {
              id: true,
              user: {
                select: {
                  id: true,
                  name: true,
                  avatar: true,
                },
              },
            },
          },
          itinerary: {
            include: {
              stops: {
                orderBy: { stopOrder: 'asc' },
                take: 3, // Only first 3 stops for listing
              },
            },
          },
          _count: {
            select: {
              participants: true,
              requests: true,
            },
          },
        },
      }),
      prisma.trip.count({ where }),
    ]);

    const totalPages = Math.ceil(totalCount / query.limit);

    return NextResponse.json({
      trips,
      pagination: {
        page: query.page,
        limit: query.limit,
        totalCount,
        totalPages,
        hasNext: query.page < totalPages,
        hasPrev: query.page > 1,
      },
    });
  } catch (error) {
    console.error('Error fetching trips:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST /api/trips - Create a new trip
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createTripSchema.parse(body);

    // Validate date logic
    const startDate = new Date(validatedData.startDate);
    const endDate = new Date(validatedData.endDate);
    
    if (startDate >= endDate) {
      return NextResponse.json(
        { error: 'End date must be after start date' },
        { status: 400 }
      );
    }

    if (startDate <= new Date()) {
      return NextResponse.json(
        { error: 'Start date must be in the future' },
        { status: 400 }
      );
    }

    // Create trip with itinerary in a transaction
    const trip = await prisma.$transaction(async (tx) => {
      // Create the trip
      const newTrip = await tx.trip.create({
        data: {
          title: validatedData.title,
          description: validatedData.description,
          creatorId: session.user.id,
          maxParticipants: validatedData.maxParticipants,
          startDate,
          endDate,
          estimatedCost: validatedData.estimatedCost,
          difficulty: validatedData.difficulty,
          meetingPoint: validatedData.meetingPoint,
          meetingCoords: validatedData.meetingCoords,
          vehicleRequired: validatedData.vehicleRequired,
          vehicleProvided: validatedData.vehicleProvided,
          vehicleDetails: validatedData.vehicleDetails,
          ageRestriction: validatedData.ageRestriction,
          genderRestriction: validatedData.genderRestriction,
          tags: validatedData.tags,
          requiresApproval: validatedData.requiresApproval,
          autoApprove: validatedData.autoApprove,
          status: 'PLANNING',
        },
      });

      // Add creator as participant
      await tx.tripParticipant.create({
        data: {
          tripId: newTrip.id,
          userId: session.user.id,
          role: 'CREATOR',
          status: 'ACTIVE',
        },
      });

      // Create itinerary if provided
      if (validatedData.itinerary?.stops?.length > 0) {
        const itinerary = await tx.tripItinerary.create({
          data: {
            tripId: newTrip.id,
          },
        });

        // Create stops with accommodations and activities
        for (let i = 0; i < validatedData.itinerary.stops.length; i++) {
          const stopData = validatedData.itinerary.stops[i];
          
          const stop = await tx.tripStop.create({
            data: {
              itineraryId: itinerary.id,
              name: stopData.name,
              description: stopData.description,
              address: stopData.address,
              coordinates: stopData.coordinates,
              arrivalDate: stopData.arrivalDate ? new Date(stopData.arrivalDate) : null,
              departureDate: stopData.departureDate ? new Date(stopData.departureDate) : null,
              duration: stopData.duration,
              stopOrder: i + 1,
              stopType: stopData.stopType,
            },
          });

          // Create accommodations
          if (stopData.accommodations?.length > 0) {
            await tx.accommodation.createMany({
              data: stopData.accommodations.map(acc => ({
                stopId: stop.id,
                name: acc.name,
                type: acc.type,
                address: acc.address,
                pricePerNight: acc.pricePerNight,
                amenities: acc.amenities,
                website: acc.website,
                bookingUrl: acc.bookingUrl,
              })),
            });
          }

          // Create activities
          if (stopData.activities?.length > 0) {
            await tx.activity.createMany({
              data: stopData.activities.map(activity => ({
                stopId: stop.id,
                name: activity.name,
                description: activity.description,
                type: activity.type,
                duration: activity.duration,
                cost: activity.cost,
                website: activity.website,
                bookingRequired: activity.bookingRequired,
              })),
            });
          }
        }
      }

      return newTrip;
    });

    // Trigger n8n workflow for trip creation
    try {
      await fetch(`${process.env.N8N_WEBHOOK_URL}/trip-created`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: trip.id,
          creatorId: session.user.id,
          title: trip.title,
          startDate: trip.startDate,
        }),
      });
    } catch (error) {
      console.error('Failed to trigger trip creation workflow:', error);
    }

    // Fetch the complete trip data to return
    const completeTrip = await prisma.trip.findUnique({
      where: { id: trip.id },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            username: true,
            avatar: true,
          },
        },
        itinerary: {
          include: {
            stops: {
              orderBy: { stopOrder: 'asc' },
              include: {
                accommodations: true,
                activities: true,
              },
            },
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(completeTrip, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating trip:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
