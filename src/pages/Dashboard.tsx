import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { generateWorkoutPlan, generateNutritionSuggestions } from '../lib/ai'
import { Dumbbell, Calendar, TrendingUp, MessageCircle, Plus, Trash2, CheckCircle } from 'lucide-react'
import { Workout, ProgressEntry } from '../types'

export default function Dashboard() {
  const { user, signOut } = useAuth()
  const [activeTab, setActiveTab] = useState<'workouts' | 'progress' | 'nutrition' | 'chat'>('workouts')
  const [workouts, setWorkouts] = useState<Workout[]>([])
  const [loading, setLoading] = useState(true)
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [generating, setGenerating] = useState(false)
  
  // Form state for generating workout
  const [goal, setGoal] = useState('Build muscle')
  const [fitnessLevel, setFitnessLevel] = useState('intermediate')
  const [daysPerWeek, setDaysPerWeek] = useState(3)

  useEffect(() => {
    fetchWorkouts()
  }, [])

  async function fetchWorkouts() {
    if (!user) return
    try {
      const { data, error } = await supabase
        .from('workouts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setWorkouts(data || [])
    } catch (error) {
      console.error('Error fetching workouts:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleGenerateWorkout() {
    setGenerating(true)
    try {
      const aiWorkouts = await generateWorkoutPlan(goal, fitnessLevel, daysPerWeek, [])
      
      // Save first workout as example
      if (aiWorkouts && aiWorkouts.length > 0) {
        const workout = aiWorkouts[0]
        const { data, error } = await supabase
          .from('workouts')
          .insert({
            user_id: user!.id,
            name: workout.name,
            description: workout.description,
            duration_minutes: workout.duration_minutes,
            difficulty: workout.difficulty,
            exercises: workout.exercises
          })
          .select()
          .single()

        if (error) throw error
        setWorkouts([data, ...workouts])
      }
      setShowGenerateModal(false)
    } catch (error) {
      console.error('Error generating workout:', error)
    } finally {
      setGenerating(false)
    }
  }

  async function deleteWorkout(id: string) {
    try {
      await supabase.from('workouts').delete().eq('id', id)
      setWorkouts(workouts.filter(w => w.id !== id))
    } catch (error) {
      console.error('Error deleting workout:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <Dumbbell className="w-8 h-8 text-blue-500" />
            <h1 className="text-2xl font-bold text-gray-900">AI Fitness Planner</h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-gray-600">{user?.full_name || user?.email}</span>
            <button
              onClick={signOut}
              className="px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg transition"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('workouts')}
              className={`py-4 px-2 border-b-2 font-medium transition ${
                activeTab === 'workouts'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Dumbbell className="w-5 h-5" />
                <span>Workouts</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('progress')}
              className={`py-4 px-2 border-b-2 font-medium transition ${
                activeTab === 'progress'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-5 h-5" />
                <span>Progress</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('nutrition')}
              className={`py-4 px-2 border-b-2 font-medium transition ${
                activeTab === 'nutrition'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5" />
                <span>Nutrition</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`py-4 px-2 border-b-2 font-medium transition ${
                activeTab === 'chat'
                  ? 'border-blue-500 text-blue-500'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <div className="flex items-center space-x-2">
                <MessageCircle className="w-5 h-5" />
                <span>AI Trainer</span>
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'workouts' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Your Workouts</h2>
              <button
                onClick={() => setShowGenerateModal(true)}
                className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition"
              >
                <Plus className="w-5 h-5" />
                <span>Generate with AI</span>
              </button>
            </div>

            {loading ? (
              <div className="text-center py-12">Loading...</div>
            ) : workouts.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl shadow-sm">
                <Dumbbell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No workouts yet</h3>
                <p className="text-gray-600 mb-4">Generate your first AI-powered workout plan!</p>
                <button
                  onClick={() => setShowGenerateModal(true)}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition"
                >
                  Generate Workout
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {workouts.map((workout) => (
                  <div key={workout.id} className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{workout.name}</h3>
                        <p className="text-sm text-gray-500">{workout.duration_minutes} minutes</p>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        workout.difficulty === 'beginner' ? 'bg-green-100 text-green-700' :
                        workout.difficulty === 'intermediate' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-red-100 text-red-700'
                      }`}>
                        {workout.difficulty}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mb-4">{workout.description}</p>
                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-900 text-sm">Exercises:</h4>
                      {workout.exercises?.slice(0, 3).map((exercise, idx) => (
                        <div key={idx} className="flex items-center space-x-2 text-sm text-gray-600">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>{exercise.name} - {exercise.sets}x{exercise.reps}</span>
                        </div>
                      ))}
                      {workout.exercises && workout.exercises.length > 3 && (
                        <p className="text-xs text-gray-500">+{workout.exercises.length - 3} more</p>
                      )}
                    </div>
                    <button
                      onClick={() => deleteWorkout(workout.id)}
                      className="mt-4 text-red-500 hover:text-red-600 text-sm flex items-center space-x-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'progress' && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm">
            <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Track Your Progress</h3>
            <p className="text-gray-600">Log your workouts and see your improvement over time.</p>
          </div>
        )}

        {activeTab === 'nutrition' && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">AI Nutrition Plans</h3>
            <p className="text-gray-600">Get personalized meal suggestions based on your goals.</p>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm">
            <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">AI Fitness Trainer</h3>
            <p className="text-gray-600">Ask questions and get instant fitness advice.</p>
          </div>
        )}
      </main>

      {/* Generate Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Generate Workout Plan</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Goal</label>
                <select
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option>Build muscle</option>
                  <option>Lose weight</option>
                  <option>Increase endurance</option>
                  <option>Improve flexibility</option>
                  <option>General fitness</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fitness Level</label>
                <select
                  value={fitnessLevel}
                  onChange={(e) => setFitnessLevel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Days per Week</label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setShowGenerateModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerateWorkout}
                disabled={generating}
                className="flex-1 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition disabled:opacity-50"
              >
                {generating ? 'Generating...' : 'Generate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
