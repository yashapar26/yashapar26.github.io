import { useState, useEffect } from 'react'

interface TypewriterProps {
  words: string[]
  typingSpeed?: number
  deletingSpeed?: number
  delayBetweenWords?: number
  className?: string
}

export function Typewriter({
  words,
  typingSpeed = 85,
  deletingSpeed = 45,
  delayBetweenWords = 1800,
  className = '',
}: TypewriterProps) {
  const [wordIndex, setWordIndex] = useState(0)
  const [text, setText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const currentWord = words[wordIndex]
    let timeout: ReturnType<typeof setTimeout> | undefined

    if (!isDeleting) {
      if (text.length < currentWord.length) {
        timeout = setTimeout(() => {
          setText(currentWord.slice(0, text.length + 1))
        }, typingSpeed)
      } else {
        timeout = setTimeout(() => {
          setIsDeleting(true)
        }, delayBetweenWords)
      }
    } else {
      if (text.length > 0) {
        timeout = setTimeout(() => {
          setText(currentWord.slice(0, text.length - 1))
        }, deletingSpeed)
      } else {
        setIsDeleting(false)
        setWordIndex((prev) => (prev + 1) % words.length)
      }
    }

    return () => {
      if (timeout) clearTimeout(timeout)
    }
  }, [text, isDeleting, wordIndex, words, typingSpeed, deletingSpeed, delayBetweenWords])

  return (
    <span className={`inline-flex items-center font-bold ${className}`}>
      <span className="bg-gradient-to-r from-primary via-highlight to-accent bg-clip-text text-transparent">
        {text}
      </span>
      <span className="ml-1 inline-block w-0.5 h-6 bg-primary animate-pulse" />
    </span>
  )
}
