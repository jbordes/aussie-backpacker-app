'use client';

import { Trip, User } from '@prisma/client';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Calendar, 
  MapPin, 
  Users, 
  DollarSign, 
  Clock,
  Car,
  Tent,
  Star,
  Heart,
  Share2
} from 'lucide-react';
import { format } from 'date-fns';
import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useMutation, useQueryClient } from 'react-query';
import { toast } from '@/hooks/use-toast';
import Link from 'next/link';
import Image from 'next/image';

type TripWithDetails = Trip & {
  creator: Pick<User, 'id' | 'name' | 'username' | 'avatar' | 'travelExperience'>;
  participants: Array<{
    id: string;
    user: Pick<User, 'id' | 'name' | 'avatar'>;
  }>;
  itinerary?: {
    stops: Array<{
      id: string;
      name: string;
      coordinates: any;
    }>;
  };
  _count: {
    participants: number;
    requests: number;
  };
};

interface TripCardProps {
  trip: TripWithDetails;
  variant?: 'default' | 'compact' | 'featured';
  showActions?: boolean;
}

export function TripCard({ trip, variant = 'default', showActions = true }: TripCardProps) {
  const { data: session } = useSession();
  const [isLiked, setIsLiked] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const queryClient = useQueryClient();

  const joinTripMutation = useMutation({
    mutationFn: async (tripId: string) => {
      const response = await fetch(`/api/trips/${tripId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to join trip');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Join request sent!',
        description: 'You\'ll be notified when the trip creator responds.',
      });
      queryClient.invalidateQueries(['trips']);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to join trip',
        variant: 'destructive',
      });
    },
  });

  const handleJoinTrip = async () => {
    if (!session) {
      toast({
        title: 'Authentication required',
        description: 'Please sign in to join trips',
        variant: 'destructive',
      });
      return;
    }

    setIsJoining(true);
    try {
      await joinTripMutation.mutateAsync(trip.id);
    } finally {
      setIsJoining(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: trip.title,
        text: trip.description,
        url: `/trips/${trip.id}`,
      });
    } else {
      await navigator.clipboard.writeText(`${window.location.origin}/trips/${trip.id}`);
      toast({
        title: 'Link copied!',
        description: 'Trip link copied to clipboard',
      });
    }
  };

  const isCreator = session?.user?.id === trip.creator.id;
  const isParticipant = trip.participants.some(p => p.user.id === session?.user?.id);
  const spotsRemaining = trip.maxParticipants - trip._count.participants;
  const isFull = spotsRemaining <= 0;

  const difficultyColors = {
    EASY: 'bg-green-100 text-green-800',
    MODERATE: 'bg-yellow-100 text-yellow-800', 
    CHALLENGING: 'bg-orange-100 text-orange-800',
    EXTREME: 'bg-red-100 text-red-800',
  };

  if (variant === 'compact') {
    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <Link href={`/trips/${trip.id}`} className="hover:underline">
              <h3 className="font-semibold text-lg truncate">{trip.title}</h3>
            </Link>
            <Badge className={difficultyColors[trip.difficulty]}>
              {trip.difficulty}
            </Badge>
          </div>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {format(new Date(trip.startDate), 'MMM d')}
            </div>
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              {trip._count.participants}/{trip.maxParticipants}
            </div>
            {trip.estimatedCost && (
              <div className="flex items-center gap-1">
                <DollarSign className="h-4 w-4" />
                ${trip.estimatedCost}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={trip.creator.avatar || undefined} />
                <AvatarFallback>{trip.creator.name?.[0]}</AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{trip.creator.name}</span>
            </div>
            
            {showActions && !isCreator && !isParticipant && (
              <Button size="sm" onClick={handleJoinTrip} disabled={isFull || isJoining}>
                {isFull ? 'Full' : 'Join'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 group">
      {/* Trip Image/Map Preview */}
      <div className="relative h-48 bg-gradient-to-r from-blue-500 to-purple-600">
        {/* Placeholder for map or trip image */}
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute top-4 right-4 flex gap-2">
          <Badge className={difficultyColors[trip.difficulty]}>
            {trip.difficulty}
          </Badge>
          {trip.vehicleProvided && (
            <Badge variant="secondary">
              <Car className="h-3 w-3 mr-1" />
              Vehicle
            </Badge>
          )}
        </div>
        
        {/* Trip Stats Overlay */}
        <div className="absolute bottom-4 left-4 text-white">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {trip.itinerary?.stops?.length || 0} stops
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {Math.ceil((new Date(trip.endDate).getTime() - new Date(trip.startDate).getTime()) / (1000 * 60 * 60 * 24))} days
            </div>
          </div>
        </div>
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Link href={`/trips/${trip.id}`} className="hover:underline">
              <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                {trip.title}
              </h3>
            </Link>
            <p className="text-muted-foreground text-sm mt-1 line-clamp-2">
              {trip.description}
            </p>
          </div>
          
          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsLiked(!isLiked)}
              className="p-2"
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-red-500 text-red-500' : ''}`} />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleShare} className="p-2">
              <Share2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Trip Details */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="font-medium">
                {format(new Date(trip.startDate), 'MMM d, yyyy')}
              </div>
              <div className="text-muted-foreground text-xs">
                to {format(new Date(trip.endDate), 'MMM d')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="font-medium">
                {trip._count.participants}/{trip.maxParticipants} travelers
              </div>
              <div className="text-muted-foreground text-xs">
                {spotsRemaining} spots left
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <div>
              <div className="font-medium">Meeting Point</div>
              <div className="text-muted-foreground text-xs truncate">
                {trip.meetingPoint}
              </div>
            </div>
          </div>

          {trip.estimatedCost && (
            <div className="flex items-center gap-2 text-sm">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <div>
                <div className="font-medium">${trip.estimatedCost} AUD</div>
                <div className="text-muted-foreground text-xs">estimated cost</div>
              </div>
            </div>
          )}
        </div>

        {/* Creator Info */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={trip.creator.avatar || undefined} />
              <AvatarFallback>{trip.creator.name?.[0]}</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium text-sm">{trip.creator.name}</div>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Star className="h-3 w-3" />
                {trip.creator.travelExperience}
              </div>
            </div>
          </div>

          {/* Participant Avatars */}
          <div className="flex -space-x-2">
            {trip.participants.slice(0, 3).map((participant) => (
              <Avatar key={participant.id} className="h-6 w-6 border-2 border-background">
                <AvatarImage src={participant.user.avatar || undefined} />
                <AvatarFallback className="text-xs">
                  {participant.user.name?.[0]}
                </AvatarFallback>
              </Avatar>
            ))}
            {trip.participants.length > 3 && (
              <div className="h-6 w-6 rounded-full bg-muted border-2 border-background flex items-center justify-center">
                <span className="text-xs font-medium">
                  +{trip.participants.length - 3}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Tags */}
        {trip.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {trip.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
            {trip.tags.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{trip.tags.length - 3} more
              </Badge>
            )}
          </div>
        )}
      </CardContent>

      {showActions && (
        <CardFooter className="pt-0">
          <div className="flex gap-2 w-full">
            {isCreator ? (
              <>
                <Button asChild className="flex-1">
                  <Link href={`/trips/${trip.id}/manage`}>Manage Trip</Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href={`/trips/${trip.id}`}>View Details</Link>
                </Button>
              </>
            ) : isParticipant ? (
              <Button asChild className="w-full">
                <Link href={`/trips/${trip.id}`}>View Trip</Link>
              </Button>
            ) : (
              <>
                <Button 
                  className="flex-1"
                  onClick={handleJoinTrip}
                  disabled={isFull || isJoining}
                >
                  {isFull ? 'Trip Full' : isJoining ? 'Joining...' : 'Join Trip'}
                </Button>
                <Button variant="outline" asChild>
                  <Link href={`/trips/${trip.id}`}>Details</Link>
                </Button>
              </>
            )}
          </div>
        </CardFooter>
      )}
    </Card>
  );
}
