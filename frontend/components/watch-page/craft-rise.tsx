"use client"

import { useRef } from "react"
import { motion, useScroll, useTransform } from "framer-motion"
import { SlideUp } from "@/components/motion/slide-up"
import { usePreferences } from "@/components/providers/preferences"

type Props = {
  heading: string
  text: string
  image: string
  alt: string
  cta?: { label: string; href: string }
}

/**
 * White editorial section of the reference's model pages (Edito + Media): the text rises in on the left,
 * while a large watch fills the right half, bleeding off the edge of the screen and turning into place
 * as the section scrolls through (the reference plays a frame sequence here). Stacked on phones.
 */
export function CraftRise({ heading, text, image, alt, cta }: Props) {
  const ref = useRef<HTMLElement>(null)
  const { reducedMotion } = usePreferences()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] })
  const rotate = useTransform(scrollYProgress, [0, 0.55], [-14, 0])
  const x = useTransform(scrollYProgress, [0, 0.55], ["12%", "0%"])
  const scale = useTransform(scrollYProgress, [0, 0.55, 1], [0.9, 1, 1.05])

  return (
    <section ref={ref} aria-label={heading} className="full-grid overflow-hidden bg-white py-[clamp(3rem,8vw,6rem)]">
      <SlideUp className="col-[main] row-start-1 self-center text-light-black m:col-[col_1/span_5]">
        <h2 className="headline70 mb-6 text-balance">{heading}</h2>
        <p className="body50 mb-8 font-light text-dark-grey">{text}</p>
        {cta && (
          <a href={cta.href} className="btn btn-filled btn-dark text-sm">
            {cta.label}
          </a>
        )}
      </SlideUp>

      <div className="col-[doc] row-start-2 mt-10 m:col-[col_7/doc-end] m:row-start-1 m:mt-0">
        <motion.img
          src={image}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="product-photo aspect-[660/894] w-full origin-center object-cover object-[30%_50%] [mask-image:linear-gradient(to_bottom,transparent,#000_12%,#000_88%,transparent)]"
          style={reducedMotion ? undefined : { rotate, x, scale }}
        />
      </div>
    </section>
  )
}
