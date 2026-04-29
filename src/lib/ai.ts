export async function generateWorkoutPlan(
  goal: string,
  fitnessLevel: string,
  daysPerWeek: number,
  availableEquipment: string[]
) {
  const prompt = `Generate a ${daysPerWeek}-day workout plan for a ${fitnessLevel} level person with the goal of "${goal}". Available equipment: ${availableEquipment.join(', ') || 'bodyweight only'}. 
  Return a JSON array of workouts, each with: name, description, duration_minutes, difficulty, and exercises array (each exercise has: name, sets, reps, weight (optional), notes).`

  try {
    // Using a free AI API - you can replace with your preferred AI service
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY || ''}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'You are a professional fitness trainer. Always respond with valid JSON only, no markdown formatting.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 2000
      })
    })

    if (!response.ok) {
      throw new Error('AI service unavailable')
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content || ''
    
    // Parse the JSON response
    const jsonMatch = content.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    return generateFallbackWorkout(goal, fitnessLevel, daysPerWeek)
  } catch (error) {
    console.error('Error generating workout plan:', error)
    return generateFallbackWorkout(goal, fitnessLevel, daysPerWeek)
  }
}

function generateFallbackWorkout(goal: string, fitnessLevel: string, daysPerWeek: number) {
  const difficulties: Record<string, 'beginner' | 'intermediate' | 'advanced'> = {
    beginner: 'beginner',
    intermediate: 'intermediate',
    advanced: 'advanced'
  }

  const baseWorkouts = [
    {
      name: 'Full Body Strength',
      description: 'Complete full body workout focusing on major muscle groups',
      duration_minutes: 45,
      difficulty: difficulties[fitnessLevel] || 'beginner',
      exercises: [
        { name: 'Push-ups', sets: 3, reps: fitnessLevel === 'beginner' ? 10 : fitnessLevel === 'intermediate' ? 15 : 20 },
        { name: 'Squats', sets: 3, reps: fitnessLevel === 'beginner' ? 12 : fitnessLevel === 'intermediate' ? 20 : 25 },
        { name: 'Lunges', sets: 3, reps: 10 },
        { name: 'Plank', sets: 3, reps: 1, notes: 'Hold for 30-60 seconds' },
        { name: 'Burpees', sets: 3, reps: fitnessLevel === 'beginner' ? 5 : fitnessLevel === 'intermediate' ? 10 : 15 }
      ]
    },
    {
      name: 'Cardio & Core',
      description: 'High intensity cardio with core strengthening',
      duration_minutes: 30,
      difficulty: difficulties[fitnessLevel] || 'beginner',
      exercises: [
        { name: 'Jumping Jacks', sets: 3, reps: 30, notes: '30 seconds' },
        { name: 'Mountain Climbers', sets: 3, reps: 20 },
        { name: 'Bicycle Crunches', sets: 3, reps: 15 },
        { name: 'Russian Twists', sets: 3, reps: 20 },
        { name: 'High Knees', sets: 3, reps: 30, notes: '30 seconds' }
      ]
    },
    {
      name: 'Upper Body Focus',
      description: 'Target chest, back, shoulders, and arms',
      duration_minutes: 40,
      difficulty: difficulties[fitnessLevel] || 'beginner',
      exercises: [
        { name: 'Push-ups', sets: 3, reps: 12 },
        { name: 'Tricep Dips', sets: 3, reps: 10 },
        { name: 'Pike Push-ups', sets: 3, reps: 8 },
        { name: 'Superman', sets: 3, reps: 12 },
        { name: 'Arm Circles', sets: 3, reps: 20, notes: '30 seconds each direction' }
      ]
    },
    {
      name: 'Lower Body Power',
      description: 'Legs and glutes focused workout',
      duration_minutes: 40,
      difficulty: difficulties[fitnessLevel] || 'beginner',
      exercises: [
        { name: 'Squats', sets: 4, reps: 15 },
        { name: 'Reverse Lunges', sets: 3, reps: 12 },
        { name: 'Calf Raises', sets: 3, reps: 20 },
        { name: 'Glute Bridges', sets: 3, reps: 15 },
        { name: 'Wall Sit', sets: 3, reps: 1, notes: 'Hold for 45 seconds' }
      ]
    }
  ]

  return baseWorkouts.slice(0, daysPerWeek)
}

export async function generateNutritionSuggestions(
  goal: string,
  currentWeight: number,
  height: number,
  age: number,
  gender: string,
  activityLevel: string
) {
  // Calculate BMR using Mifflin-St Jeor Equation
  let bmr: number
  if (gender === 'male') {
    bmr = 10 * currentWeight + 6.25 * height - 5 * age + 5
  } else {
    bmr = 10 * currentWeight + 6.25 * height - 5 * age - 161
  }

  // Activity multiplier
  const activityMultipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9
  }

  const tdee = bmr * (activityMultipliers[activityLevel] || 1.55)

  // Adjust based on goal
  let targetCalories: number
  if (goal.includes('lose') || goal.includes('cut')) {
    targetCalories = tdee - 500
  } else if (goal.includes('gain') || goal.includes('bulk')) {
    targetCalories = tdee + 300
  } else {
    targetCalories = tdee
  }

  // Macro distribution (balanced approach)
  const protein = Math.round((targetCalories * 0.3) / 4)
  const carbs = Math.round((targetCalories * 0.4) / 4)
  const fat = Math.round((targetCalories * 0.3) / 9)

  return {
    daily_calories: Math.round(targetCalories),
    protein_grams: protein,
    carbs_grams: carbs,
    fat_grams: fat,
    meals: generateMealPlan(targetCalories, protein, carbs, fat)
  }
}

function generateMealPlan(calories: number, protein: number, carbs: number, fat: number) {
  const mealDistribution = [0.25, 0.3, 0.25, 0.2] // Breakfast, Lunch, Dinner, Snack
  
  return [
    {
      name: 'Breakfast',
      calories: Math.round(calories * mealDistribution[0]),
      protein: Math.round(protein * mealDistribution[0]),
      carbs: Math.round(carbs * mealDistribution[0]),
      fat: Math.round(fat * mealDistribution[0]),
      time: '08:00',
      suggestions: ['Oatmeal with fruits and nuts', 'Scrambled eggs with whole grain toast', 'Greek yogurt with berries']
    },
    {
      name: 'Lunch',
      calories: Math.round(calories * mealDistribution[1]),
      protein: Math.round(protein * mealDistribution[1]),
      carbs: Math.round(carbs * mealDistribution[1]),
      fat: Math.round(fat * mealDistribution[1]),
      time: '13:00',
      suggestions: ['Grilled chicken salad with quinoa', 'Turkey wrap with vegetables', 'Salmon with brown rice and steamed veggies']
    },
    {
      name: 'Dinner',
      calories: Math.round(calories * mealDistribution[2]),
      protein: Math.round(protein * mealDistribution[2]),
      carbs: Math.round(carbs * mealDistribution[2]),
      fat: Math.round(fat * mealDistribution[2]),
      time: '19:00',
      suggestions: ['Lean beef stir-fry with vegetables', 'Baked cod with sweet potato', 'Chicken breast with roasted vegetables']
    },
    {
      name: 'Snack',
      calories: Math.round(calories * mealDistribution[3]),
      protein: Math.round(protein * mealDistribution[3]),
      carbs: Math.round(carbs * mealDistribution[3]),
      fat: Math.round(fat * mealDistribution[3]),
      time: '16:00',
      suggestions: ['Protein shake', 'Apple with almond butter', 'Mixed nuts and dried fruits']
    }
  ]
}

export async function chatWithTrainer(message: string, context?: any) {
  const prompt = `You are an AI fitness trainer assistant. The user asks: "${message}"
  ${context ? `Context: User's goal is ${context.goal}, fitness level is ${context.fitnessLevel}.` : ''}
  Provide a helpful, encouraging, and informative response about fitness, nutrition, or workout advice.`

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY || ''}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'You are a friendly and knowledgeable fitness trainer. Provide clear, actionable advice.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    })

    if (!response.ok) {
      throw new Error('AI service unavailable')
    }

    const data = await response.json()
    return data.choices[0]?.message?.content || 'Sorry, I could not process your request. Please try again.'
  } catch (error) {
    console.error('Chat error:', error)
    return 'I apologize, but I\'m having trouble connecting right now. Here\'s some general advice: Stay consistent with your workouts, maintain proper form, eat balanced meals, and get adequate rest. Keep pushing forward!'
  }
}
