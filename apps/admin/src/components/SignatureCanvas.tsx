'use client'

import { useRef, useState, useEffect } from 'react'
import { Eraser, Check, X } from 'lucide-react'

interface SignatureCanvasProps {
 onSignatureChange: (signatureData: string | null) => void
}

export default function SignatureCanvas({ onSignatureChange }: SignatureCanvasProps) {
 const canvasRef = useRef<HTMLCanvasElement | null>(null)
 const [isDrawing, setIsDrawing] = useState(false)
 const [hasStroke, setHasStroke] = useState(false)

 useEffect(() => {
 const canvas = canvasRef.current
 if (!canvas) return
 const ctx = canvas.getContext('2d')
 if (!ctx) return

 // Set high-DPI resolution
 const rect = canvas.getBoundingClientRect()
 canvas.width = rect.width * 2
 canvas.height = rect.height * 2
 ctx.scale(2, 2)

 ctx.lineCap = 'round'
 ctx.lineJoin = 'round'
 ctx.strokeStyle = '#1E1E1E'
 ctx.lineWidth = 2.5
 }, [])

 const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
 setIsDrawing(true)
 const canvas = canvasRef.current
 if (!canvas) return
 const ctx = canvas.getContext('2d')
 if (!ctx) return

 const rect = canvas.getBoundingClientRect()
 const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
 const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

 ctx.beginPath()
 ctx.moveTo(clientX - rect.left, clientY - rect.top)
 }

 const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
 if (!isDrawing) return
 const canvas = canvasRef.current
 if (!canvas) return
 const ctx = canvas.getContext('2d')
 if (!ctx) return

 const rect = canvas.getBoundingClientRect()
 const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
 const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY

 ctx.lineTo(clientX - rect.left, clientY - rect.top)
 ctx.stroke()
 setHasStroke(true)
 onSignatureChange(canvas.toDataURL('image/png'))
 }

 const stopDrawing = () => {
 setIsDrawing(false)
 }

 const clearCanvas = () => {
 const canvas = canvasRef.current
 if (!canvas) return
 const ctx = canvas.getContext('2d')
 if (!ctx) return
 ctx.clearRect(0, 0, canvas.width, canvas.height)
 setHasStroke(false)
 onSignatureChange(null)
 }

 return (
 <div className="space-y-2">
 <div className="relative border-2 border-dashed border-gray-300 rounded-xl bg-white overflow-hidden touch-none">
 <canvas
 ref={canvasRef}
 onMouseDown={startDrawing}
 onMouseMove={draw}
 onMouseUp={stopDrawing}
 onMouseLeave={stopDrawing}
 onTouchStart={startDrawing}
 onTouchMove={draw}
 onTouchEnd={stopDrawing}
 className="w-full h-36 cursor-crosshair block"
 />
 {!hasStroke && (
 <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-zinc-400 text-xs">
 Draw your signature here with touch or mouse
 </div>
 )}
 </div>

 <div className="flex justify-between items-center text-xs">
 <span className="text-[11px] text-zinc-400">Sign within the bordered box</span>
 <button
 type="button"
 onClick={clearCanvas}
 disabled={!hasStroke}
 className="inline-flex items-center gap-1 text-zinc-500 hover:text-rose-600 disabled:opacity-30 font-medium"
 >
 <Eraser className="w-3.5 h-3.5" /> Clear Signature
 </button>
 </div>
 </div>
 )
}
