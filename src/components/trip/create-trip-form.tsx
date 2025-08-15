'use client';

import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from 'react-query';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { CalendarIcon, MapPin, Plus, Trash2, Car, Users, DollarSign } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const createTripSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(100),
  description: z.string().min(10, 'Description must be at least 10 characters').max(2000),
  maxParticipants: z.number().min(2).max(20),
  startDate: z.date(),
  endDate: z.date(),
  estimatedCost: z.number().optional(),
  difficulty: z.enum(['EASY', 'MODERATE', 'CHALLENGING', 'EXTREME']),
  meetingPoint: z.string().min(5),
  vehicleRequired: z.boolean(),
  vehicleProvided: z.boolean(),
  vehicleDetails: z.object({
    type: z.string(),
    capacity: z.number(),
    features: z.array(z.string()),
  }).optional(),
  ageRestriction: z.string().optional(),
  genderRestriction: z.enum(['MALE_ONLY', 'FEMALE_ONLY', 'MIXED']).optional(),
  tags: z.array(z.string()),
  requiresApproval: z.boolean(),
  autoApprove: z.boolean(),
  stops: z.array(z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    address: z.string().min(1),
    coordinates: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
    arrivalDate: z.date().optional(),
    departureDate: z.date().optional(),
    duration: z.number().optional(),
    stopType: z.enum(['DESTINATION', 'REST_STOP', 'FUEL_STOP', 'OVERNIGHT', 'ACTIVITY']),
  })),
});

type CreateTripFormData = z.infer<typeof createTripSchema>;

const difficultyOptions = [
  { value: 'EASY', label: 'Easy', description: 'Suitable for beginners' },
  { value: 'MODERATE', label: 'Moderate', description: 'Some experience helpful' },
  { value: 'CHALLENGING', label: 'Challenging', description: 'Experienced travelers' },
  { value: 'EXTREME', label: 'Extreme', description: 'Expert level only' },
];

const stopTypes = [
  { value: 'DESTINATION', label: 'Destination' },
  { value: 'REST_STOP', label: 'Rest Stop' },
  { value: 'FUEL_STOP', label: 'Fuel Stop' },
  { value: 'OVERNIGHT', label: 'Overnight' },
  { value: 'ACTIVITY', label: 'Activity' },
];

const popularTags = [
  'Adventure', 'Budget-friendly', 'Photography', 'Hiking', 'Surfing',
  'Culture', 'Nightlife', 'Food', 'Nature', 'Camping', 'Road Trip',
  'Backpacking', 'Beach', 'Mountains', 'Desert', 'Wildlife'
];

export function CreateTripForm() {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const router = useRouter();
  const queryClient = useQueryClient();

  const form = useForm<CreateTripFormData>({
    resolver: zodResolver(createTripSchema),
    defaultValues: {
      title: '',
      description: '',
      maxParticipants: 4,
      difficulty: 'EASY',
      meetingPoint: '',
      vehicleRequired: false,
      vehicleProvided: false,
      tags: [],
      requiresApproval: true,
      autoApprove: false,
      stops: [
        {
          name: '',
          address: '',
          coordinates: { lat: 0, lng: 0 },
          stopType: 'DESTINATION',
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'stops',
  });

  const createTripMutation = useMutation({
    mutationFn: async (data: CreateTripFormData) => {
      const response = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          tags: selectedTags,
          itinerary: {
            stops: data.stops.map((stop, index) => ({
              ...stop,
              stopOrder: index + 1,
              accommodations: [],
              activities: [],
            })),
          },
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create trip');
      }

      return response.json();
    },
    onSuccess: (trip) => {
      toast({
        title: 'Trip created successfully!',
        description: 'Your trip is now live and others can join.',
      });
      queryClient.invalidateQueries(['trips']);
      router.push(`/trips/${trip.id}`);
    },
    onError: (error: any) => {
      toast({
        title: 'Error creating trip',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: CreateTripFormData) => {
    // Validate dates
    if (data.endDate <= data.startDate) {
      toast({
        title: 'Invalid dates',
        description: 'End date must be after start date',
        variant: 'destructive',
      });
      return;
    }

    if (data.startDate <= new Date()) {
      toast({
        title: 'Invalid start date',
        description: 'Start date must be in the future',
        variant: 'destructive',
      });
      return;
    }

    createTripMutation.mutate(data);
  };

  const nextStep = () => {
    setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
  };

  const addTag = (tag: string) => {
    if (!selectedTags.includes(tag) && selectedTags.length < 10) {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const removeTag = (tag: string) => {
    setSelectedTags(selectedTags.filter(t => t !== tag));
  };

  const addStop = () => {
    append({
      name: '',
      address: '',
      coordinates: { lat: 0, lng: 0 },
      stopType: 'DESTINATION',
    });
  };

  const steps = [
    { number: 1, title: 'Basic Info', description: 'Trip details and overview' },
    { number: 2, title: 'Itinerary', description: 'Plan your route and stops' },
    { number: 3, title: 'Settings', description: 'Preferences and requirements' },
    { number: 4, title: 'Review', description: 'Confirm and publish' },
  ];

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Progress Steps */}
      <div className="mb-8">
        <nav aria-label="Progress">
          <ol className="flex items-center justify-center space-x-4">
            {steps.map((step, index) => (
              <li key={step.number} className="flex items-center">
                <div
                  className={cn(
                    'flex items-center justify-center w-8 h-8 rounded-full border-2',
                    currentStep >= step.number
                      ? 'bg-primary border-primary text-primary-foreground'
                      : 'border-muted-foreground text-muted-foreground'
                  )}
                >
                  {step.number}
                </div>
                <div className="ml-3 hidden sm:block">
                  <p className={cn(
                    'text-sm font-medium',
                    currentStep >= step.number ? 'text-primary' : 'text-muted-foreground'
                  )}>
                    {step.title}
                  </p>
                  <p className="text-xs text-muted-foreground">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className="w-16 h-px bg-muted-foreground/30 ml-4" />
                )}
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        {/* Step 1: Basic Info */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Tell us about your trip</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Trip Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Epic East Coast Adventure"
                  {...form.register('title')}
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Describe your trip, what you'll do, see, and experience..."
                  rows={4}
                  {...form.register('description')}
                />
                {form.formState.errors.description && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxParticipants">Max Travelers</Label>
                  <Input
                    id="maxParticipants"
                    type="number"
                    min="2"
                    max="20"
                    {...form.register('maxParticipants', { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="difficulty">Difficulty Level</Label>
                  <Select onValueChange={(value) => form.setValue('difficulty', value as any)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      {difficultyOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div>
                            <div className="font-medium">{option.label}</div>
                            <div className="text-xs text-muted-foreground">
                              {option.description}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="estimatedCost">Estimated Cost (AUD)</Label>
                  <Input
                    id="estimatedCost"
                    type="number"
                    min="0"
                    placeholder="Optional"
                    {...form.register('estimatedCost', { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !form.watch('startDate') && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {form.watch('startDate') ? (
                          format(form.watch('startDate'), "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={form.watch('startDate')}
                        onSelect={(date) => form.setValue('startDate', date!)}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !form.watch('endDate') && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {form.watch('endDate') ? (
                          format(form.watch('endDate'), "PPP")
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={form.watch('endDate')}
                        onSelect={(date) => form.setValue('endDate', date!)}
                        disabled={(date) => date < (form.watch('startDate') || new Date())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="meetingPoint">Meeting Point *</Label>
                <Input
                  id="meetingPoint"
                  placeholder="e.g., Central Station, Sydney"
                  {...form.register('meetingPoint')}
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button onClick={nextStep} className="ml-auto">
                Next Step
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 2: Itinerary */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Plan your itinerary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {fields.map((field, index) => (
                <Card key={field.id} className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-medium">Stop {index + 1}</h4>
                    {fields.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Stop Name *</Label>
                      <Input
                        placeholder="e.g., Blue Mountains"
                        {...form.register(`stops.${index}.name`)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Stop Type</Label>
                      <Select
                        onValueChange={(value) => 
                          form.setValue(`stops.${index}.stopType`, value as any)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          {stopTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="md:col-span-2 space-y-2">
                      <Label>Address *</Label>
                      <Input
                        placeholder="Enter the address or location"
                        {...form.register(`stops.${index}.address`)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Description</Label>
                      <Textarea
                        placeholder="What will you do here?"
                        rows={2}
                        {...form.register(`stops.${index}.description`)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Duration (hours)</Label>
                      <Input
                        type="number"
                        min="1"
                        placeholder="How long to stay?"
                        {...form.register(`stops.${index}.duration`, { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                </Card>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={addStop}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Another Stop
              </Button>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button type="button" variant="outline" onClick={prevStep}>
                Previous
              </Button>
              <Button onClick={nextStep}>Next Step</Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 3: Settings */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Trip preferences and requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Vehicle Options */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Car className="h-4 w-4" />
                  Vehicle Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="vehicleRequired"
                      {...form.register('vehicleRequired')}
                    />
                    <Label htmlFor="vehicleRequired">Vehicle required to join</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="vehicleProvided"
                      {...form.register('vehicleProvided')}
                    />
                    <Label htmlFor="vehicleProvided">I'm providing a vehicle</Label>
                  </div>
                </div>
              </div>

              {/* Restrictions */}
              <div className="space-y-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Group Preferences
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Age Restriction</Label>
                    <Select onValueChange={(value) => form.setValue('ageRestriction', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="No restriction" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="18+">18+ only</SelectItem>
                        <SelectItem value="21+">21+ only</SelectItem>
                        <SelectItem value="25+">25+ only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Gender Preference</Label>
                    <Select onValueChange={(value) => form.setValue('genderRestriction', value as any)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Mixed group" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MIXED">Mixed group</SelectItem>
                        <SelectItem value="MALE_ONLY">Male only</SelectItem>
                        <SelectItem value="FEMALE_ONLY">Female only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Join Settings */}
              <div className="space-y-4">
                <h4 className="font-medium">Join Settings</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="requiresApproval"
                      {...form.register('requiresApproval')}
                    />
                    <Label htmlFor="requiresApproval">
                      Require approval for join requests
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="autoApprove"
                      disabled={form.watch('requiresApproval')}
                      {...form.register('autoApprove')}
                    />
                    <Label htmlFor="autoApprove">
                      Auto-approve matching travelers
                    </Label>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-4">
                <h4 className="font-medium">Tags (Help others find your trip)</h4>
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant={selectedTags.includes(tag) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => 
                        selectedTags.includes(tag) ? removeTag(tag) : addTag(tag)
                      }
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="gap-1">
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button type="button" variant="outline" onClick={prevStep}>
                Previous
              </Button>
              <Button onClick={nextStep}>Review Trip</Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 4: Review */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Review your trip</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Trip Summary */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold">{form.watch('title')}</h3>
                  <p className="text-muted-foreground">{form.watch('description')}</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Travelers</Label>
                    <p className="font-medium">{form.watch('maxParticipants')} max</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Difficulty</Label>
                    <p className="font-medium">{form.watch('difficulty')}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Duration</Label>
                    <p className="font-medium">
                      {form.watch('startDate') && form.watch('endDate') &&
                        Math.ceil((form.watch('endDate').getTime() - form.watch('startDate').getTime()) / (1000 * 60 * 60 * 24))
                      } days
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Cost</Label>
                    <p className="font-medium">
                      {form.watch('estimatedCost') ? `$${form.watch('estimatedCost')}` : 'TBD'}
                    </p>
                  </div>
                </div>

                <div>
                  <Label className="text-sm text-muted-foreground">Itinerary</Label>
                  <div className="mt-2 space-y-2">
                    {form.watch('stops').map((stop, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs">
                          {index + 1}
                        </div>
                        <span>{stop.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {stop.stopType?.replace('_', ' ')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedTags.length > 0 && (
                  <div>
                    <Label className="text-sm text-muted-foreground">Tags</Label>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {selectedTags.map((tag) => (
                        <Badge key={tag} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button type="button" variant="outline" onClick={prevStep}>
                Previous
              </Button>
              <Button
                type="submit"
                disabled={createTripMutation.isLoading}
              >
                {createTripMutation.isLoading ? 'Creating...' : 'Create Trip'}
              </Button>
            </CardFooter>
          </Card>
        )}
      </form>
    </div>
  );
}
