'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import toast from 'react-hot-toast'
import { TaskFileUpload } from './TaskFileUpload'

type FormData = {
  title: string
  description: string
  type: 'VIRTUAL' | 'IN_PERSON'
  category: string
  subcategory?: string
  scheduledAt?: string
  price?: number
  address?: string
  lat?: number
  lng?: number
  estimatedDurationMins?: number
}

const CATEGORIES = [
  'AI Model Training',
  'Machine Learning',
  'LLM Integration',
  'AI Chatbot Development',
  'Computer Vision',
  'Natural Language Processing',
  'AI Automation',
  'AI Consulting',
  'Prompt Engineering',
  'AI Data Analysis',
  'Generative AI',
  'AI Model Fine-tuning',
  'Other',
]

export const TaskCreateForm: React.FC = () => {
  const router = useRouter()
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      type: 'VIRTUAL',
    },
  })
  
  const [attachmentIds, setAttachmentIds] = useState<string[]>([])
  
  // Watch category to ensure it's included in form data
  const categoryValue = watch('category')
  
  // Register category as a hidden field so it's included in form submission
  register('category', { required: 'Category is required' })

  const taskType = watch('type')
  const descriptionValue = watch('description') || ''

  // Count words in description
  const wordCount = descriptionValue.trim().split(/\s+/).filter(word => word.length > 0).length
  const maxWords = 3000

  const onSubmit = async (data: FormData) => {
    try {
      // Validate category is selected
      if (!data.category || data.category.trim() === '') {
        toast.error('Please select a category')
        return
      }
      
      // Map form data to API schema: price -> budget, format scheduledAt
      const apiData: any = {
        title: data.title.trim(),
        description: data.description.trim(),
        type: data.type || 'VIRTUAL',
        category: data.category.trim(),
      }
      
      // Add optional fields only if they have values (don't send null for optional fields)
      if (data.subcategory && data.subcategory.trim()) {
        apiData.subcategory = data.subcategory.trim()
      }
      
      if (data.price && data.price > 0) {
        apiData.budget = data.price
      }
      
      if (data.estimatedDurationMins && data.estimatedDurationMins > 0) {
        apiData.estimatedDurationMins = data.estimatedDurationMins
      }
      
      if (data.address && data.address.trim()) {
        apiData.address = data.address.trim()
      }
      
      if (data.lat !== undefined && data.lat !== null) {
        apiData.lat = data.lat
      }
      
      if (data.lng !== undefined && data.lng !== null) {
        apiData.lng = data.lng
      }
      
      // Convert datetime-local to ISO string if provided
      if (data.scheduledAt && data.scheduledAt.trim() !== '') {
        const date = new Date(data.scheduledAt)
        if (!isNaN(date.getTime())) {
          apiData.scheduledAt = date.toISOString()
        }
      }
      
      // Remove any undefined values to avoid issues with strict schema
      Object.keys(apiData).forEach(key => {
        if (apiData[key] === undefined) {
          delete apiData[key]
        }
      })
      
      // Debug: log what we're sending
      console.log('📤 Sending task data:', JSON.stringify(apiData, null, 2))

      const response = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiData),
      })
      
      // Debug: log response
      console.log('📥 Response status:', response.status, response.statusText)

      if (!response.ok) {
        const error = await response.json()
        // Show detailed validation errors if available
        if (error.details && Array.isArray(error.details)) {
          const errorMessages = error.details.map((d: any) => `${d.field}: ${d.message}`).join(', ')
          throw new Error(error.error + ': ' + errorMessages)
        }
        throw new Error(error.error || 'Failed to create task')
      }

      const task = await response.json()
      toast.success('Task created successfully!')
      router.push(`/tasks/${task.id}`)
    } catch (error: any) {
      toast.error(error.message || 'Failed to create task')
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Post a New Task</CardTitle>
        <CardDescription>
          Describe what you need help with. Experts will submit offers.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              {...register('title', { required: 'Title is required' })}
              placeholder="e.g., Fix React component bug"
              className="mt-1"
            />
            {errors.title && (
              <p className="text-sm text-destructive mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="description">Description *</Label>
            <div className="relative">
              <Textarea
                id="description"
                {...register('description', { required: 'Description is required' })}
                placeholder="Describe the problem, what you've tried, and what you need..."
                className="mt-1 min-h-[120px] pr-16"
              />
              <div className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                {wordCount} / {maxWords} words
              </div>
            </div>
            {errors.description && (
              <p className="text-sm text-destructive mt-1">{errors.description.message}</p>
            )}
          </div>

          <div>
            <TaskFileUpload
              onFilesUploaded={setAttachmentIds}
              maxFiles={5}
            />
          </div>

          <div>
            <Label htmlFor="category">Category *</Label>
            <Select
              value={categoryValue || ''}
              onValueChange={(value) => {
                setValue('category', value, { shouldValidate: true, shouldDirty: true })
              }}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && (
              <p className="text-sm text-destructive mt-1">{errors.category.message}</p>
            )}
            {!categoryValue && (
              <p className="text-xs text-destructive mt-1">Please select a category</p>
            )}
          </div>

          <div className="flex gap-4">
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="virtual"
                value="VIRTUAL"
                {...register('type')}
                className="w-4 h-4"
              />
              <Label htmlFor="virtual" className="cursor-pointer">
                Virtual
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="radio"
                id="in-person"
                value="IN_PERSON"
                {...register('type')}
                className="w-4 h-4"
              />
              <Label htmlFor="in-person" className="cursor-pointer">
                In-Person
              </Label>
            </div>
          </div>

          {taskType === 'IN_PERSON' && (
            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                {...register('address')}
                placeholder="Enter street address"
                className="mt-1"
              />
            </div>
          )}

          <div>
            <Label htmlFor="price">Budget (Optional)</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              {...register('price', { valueAsNumber: true })}
              placeholder="0.00"
              className="mt-1"
            />
            <p className="text-sm text-muted-foreground mt-1">
              Leave blank to receive offers from experts
            </p>
          </div>

          <div>
            <Label htmlFor="scheduledAt">Schedule (Optional)</Label>
            <Input
              id="scheduledAt"
              type="datetime-local"
              {...register('scheduledAt')}
              className="mt-1"
            />
          </div>

          <Button type="submit" className="w-full">
            Post Task
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

